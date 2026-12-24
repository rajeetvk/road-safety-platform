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
import { DomainEvent } from '../../common/events/domain-events.js';
import { TokenService } from '../auth/token.service.js';

const OPERATORS_ROOM = 'operators';
const vehicleRoom = (vehicleId: string) => `vehicle:${vehicleId}`;

/** Pushes live events: operators receive all, drivers only their own vehicle's. */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  private readonly server: Server<DefaultEventsMap, ServerToClientEvents>;

  constructor(private readonly tokens: TokenService) {}

  async handleConnection(socket: Socket): Promise<void> {
    const { token } = socket.handshake.auth as { token?: unknown };
    const user = typeof token === 'string' ? await this.tokens.verify(token) : null;

    if (user?.role === 'OPERATOR') {
      await socket.join(OPERATORS_ROOM);
    } else if (user?.vehicleId) {
      await socket.join(vehicleRoom(user.vehicleId));
    } else {
      socket.disconnect(true);
    }
  }

  @OnEvent(DomainEvent.TelemetryRecorded)
  onTelemetry(telemetry: VehicleTelemetry): void {
    this.server.to(OPERATORS_ROOM).emit('telemetry:updated', telemetry);
  }

  @OnEvent(DomainEvent.HazardRaised)
  onHazard(hazard: Hazard): void {
    this.toOperatorsAnd(hazard.vehicleId).emit('hazard:raised', hazard);
  }

  @OnEvent(DomainEvent.IncidentReported)
  @OnEvent(DomainEvent.IncidentStatusChanged)
  onIncident(incident: Incident): void {
    this.toOperatorsAnd(incident.vehicleId).emit('incident:changed', incident);
  }

  @OnEvent(DomainEvent.AlertRaised)
  onAlert(alert: NearbyAlert): void {
    this.toOperatorsAnd(alert.vehicleId).emit('alert:raised', alert);
  }

  private toOperatorsAnd(vehicleId: string) {
    return this.server.to([OPERATORS_ROOM, vehicleRoom(vehicleId)]);
  }
}
