import { Injectable, Logger } from '@nestjs/common';
import { type PushMessage, PushNotifier } from './push-notifier.js';

@Injectable()
export class LogPushNotifier extends PushNotifier {
  private readonly logger = new Logger('Push');

  override send({ vehicleId, title, body }: PushMessage): Promise<void> {
    this.logger.log(`To ${vehicleId}: ${title} - ${body}`);
    return Promise.resolve();
  }
}
