import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DomainEventPayloads } from './domain-events.js';

/** Typed wrapper, so an event cannot be published with the wrong payload. */
@Injectable()
export class DomainEventBus {
  constructor(private readonly emitter: EventEmitter2) {}

  publish<Name extends keyof DomainEventPayloads>(
    name: Name,
    payload: DomainEventPayloads[Name],
  ): void {
    this.emitter.emit(name, payload);
  }
}
