import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { type OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type {
  Hazard,
  Incident,
  NearbyAlert,
  ServerToClientEvents,
  VehicleTelemetry,
} from '@road-safety/contracts';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import { errorText } from '../../common/error-text.js';
import { DomainEvent } from '../../common/events/domain-events.js';
import { AlertsService } from '../alerts/alerts.service.js';
import { TokenService } from '../auth/token.service.js';

const OPERATORS_ROOM = 'operators';
/**
 * An older warning was sent late, after a lost connection. The danger has passed,
 * because the vehicle repeats a warning every few seconds while it lasts.
 */
const MAX_WARNING_AGE_MS = 5_000;
const vehicleRoom = (vehicleId: string) => `vehicle:${vehicleId}`;

/** Pushes live events: operators receive all, drivers only their own vehicle's. */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private readonly server: Server<DefaultEventsMap, ServerToClientEvents>;

  constructor(
    private readonly tokens: TokenService,
    private readonly alerts: AlertsService,
  ) {}

  async handleConnection(socket: Socket<DefaultEventsMap, ServerToClientEvents>): Promise<void> {
    const { token } = socket.handshake.auth as { token?: unknown };
    const user = typeof token === 'string' ? await this.tokens.verify(token) : null;

    if (user?.role === 'OPERATOR') {
      await socket.join(OPERATORS_ROOM);
    } else if (user?.vehicleId) {
      await socket.join(vehicleRoom(user.vehicleId));
      await this.sendOpenAlerts(socket, user.vehicleId);
    } else {
      socket.disconnect(true);
    }
  }

  private async sendOpenAlerts(
    socket: Socket<DefaultEventsMap, ServerToClientEvents>,
    vehicleId: string,
  ): Promise<void> {
    try {
      socket.emit('alerts:current', await this.alerts.listForVehicle(vehicleId));
    } catch (error) {
      this.logger.error(`Open alerts not sent to ${vehicleId}: ${errorText(error)}`);
      // Closing only the connection makes the phone connect again, so it tries again.
      socket.conn.close();
    }
  }

  @OnEvent(DomainEvent.TelemetryRecorded)
  onTelemetry(telemetry: VehicleTelemetry): void {
    this.server.to(OPERATORS_ROOM).emit('telemetry:updated', telemetry);
  }

  @OnEvent(DomainEvent.HazardRaised)
  onHazard(hazard: Hazard): void {
    const ageMs = Date.now() - Date.parse(hazard.detectedAt);
    if (ageMs <= MAX_WARNING_AGE_MS) {
      this.toOperatorsAnd(hazard.vehicleId).emit('hazard:raised', hazard);
      return;
    }
    this.server.to(OPERATORS_ROOM).emit('hazard:raised', hazard);
    // A device clock that is slow has the same effect, and nobody would notice it.
    this.logger.warn(
      `Warning from ${hazard.vehicleId} is ${Math.round(ageMs / 1000)} s old and was not shown ` +
        'to the driver. If this happens all the time, check the clock of the device.',
    );
  }

  @OnEvent(DomainEvent.IncidentReported)
  @OnEvent(DomainEvent.IncidentStatusChanged)
  onIncident(incident: Incident): void {
    this.toOperatorsAnd(incident.vehicleId).emit('incident:changed', incident);
    // Any driver may have been alerted, so all are told. The id reveals nothing.
    if (incident.status === 'RESOLVED') this.server.emit('incident:resolved', incident.id);
  }

  @OnEvent(DomainEvent.AlertRaised)
  onAlert(alert: NearbyAlert): void {
    this.toOperatorsAnd(alert.vehicleId).emit('alert:raised', alert);
  }

  private toOperatorsAnd(vehicleId: string) {
    return this.server.to([OPERATORS_ROOM, vehicleRoom(vehicleId)]);
  }
}
