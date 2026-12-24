import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type MqttContext, RpcException } from '@nestjs/microservices';
import { vehicleIdFromTopic, vehicleIdSchema } from '@road-safety/contracts';

/** Reads the vehicle id from the MQTT topic, e.g. "vehicles/TRK-101/telemetry". */
export const TopicVehicleId = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const topic = context.switchToRpc().getContext<MqttContext>().getTopic();
  const vehicleId = vehicleIdSchema.safeParse(vehicleIdFromTopic(topic));
  if (!vehicleId.success) throw new RpcException('Topic has no valid vehicle id');
  return vehicleId.data;
});
