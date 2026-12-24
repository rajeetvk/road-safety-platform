import { Body, Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type TelemetryReport,
  telemetryReportSchema,
  vehicleIdSchema,
} from '@road-safety/contracts';
import { Roles } from '../auth/access/auth.decorators.js';
import { OwnVehicleGuard } from '../auth/access/own-vehicle.guard.js';
import { TelemetryService } from './telemetry.service.js';

/** GPS readings from the mobile app. */
@ApiTags('Telemetry')
@ApiBearerAuth()
@Controller('vehicles/:vehicleId/telemetry')
export class TelemetryController {
  constructor(private readonly telemetry: TelemetryService) {}

  @Roles('DRIVER')
  @UseGuards(OwnVehicleGuard)
  @Post()
  @HttpCode(204)
  async record(
    @Param('vehicleId', { schema: vehicleIdSchema }) vehicleId: string,
    @Body({ schema: telemetryReportSchema }) report: TelemetryReport,
  ): Promise<void> {
    await this.telemetry.record(vehicleId, report);
  }
}
