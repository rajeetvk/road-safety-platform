export interface PushMessage {
  vehicleId: string;
  title: string;
  body: string;
}

/**
 * Sends a notification to a driver's phone.
 * The POC logs it. For production, add a Firebase Cloud Messaging class and
 * select it in notifications.module.ts. Nothing else has to change.
 */
export abstract class PushNotifier {
  abstract send(message: PushMessage): Promise<void>;
}
