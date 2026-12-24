import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { IncidentType, NearbyAlert } from '@road-safety/contracts';
import { DomainEvent } from '../../common/events/domain-events.js';
import { PushNotifier } from './push-notifier.js';

const TITLES: Record<IncidentType, string> = {
  ACCIDENT: 'Accident ahead',
  FIRE: 'Fire nearby',
};

/** Turns nearby alerts into push notifications. */
@Injectable()
export class NotificationsListener {
  constructor(private readonly push: PushNotifier) {}

  @OnEvent(DomainEvent.AlertRaised)
  async onAlert({ vehicleId, distanceM, incident }: NearbyAlert): Promise<void> {
    await this.push.send({
      vehicleId,
      title: TITLES[incident.type],
      body: `${Math.round(distanceM)} m away. Slow down and keep clear.`,
    });
  }
}
