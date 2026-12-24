import { Module } from '@nestjs/common';
import { HazardsMqttController } from './hazards.mqtt-controller.js';
import { HazardsRepository } from './hazards.repository.js';
import { HazardsService } from './hazards.service.js';

@Module({
  controllers: [HazardsMqttController],
  providers: [HazardsService, HazardsRepository],
  exports: [HazardsService],
})
export class HazardsModule {}
