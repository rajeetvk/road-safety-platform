import { Module } from '@nestjs/common';
import { LogPushNotifier } from './log-push-notifier.js';
import { NotificationsListener } from './notifications.listener.js';
import { PushNotifier } from './push-notifier.js';

@Module({
  providers: [NotificationsListener, { provide: PushNotifier, useClass: LogPushNotifier }],
})
export class NotificationsModule {}
