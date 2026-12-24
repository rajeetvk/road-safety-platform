import { type ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import type { MqttContext } from '@nestjs/microservices';
import { EMPTY, type Observable } from 'rxjs';

/**
 * Logs and drops a device message that cannot be processed.
 * MQTT has no reply, so one faulty device must not affect the others.
 */
@Catch()
export class MqttExceptionFilter {
  private readonly logger = new Logger('MQTT');

  catch(exception: unknown, host: ArgumentsHost): Observable<never> {
    const topic = host.switchToRpc().getContext<MqttContext>().getTopic();
    this.logger.warn(`Dropped message on ${topic}: ${describe(exception)}`);
    return EMPTY;
  }
}

function describe(exception: unknown): string {
  if (exception instanceof HttpException) return JSON.stringify(exception.getResponse());
  return exception instanceof Error ? exception.message : String(exception);
}
