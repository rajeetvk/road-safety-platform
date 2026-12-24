import { Body, Controller, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type Incident,
  type IncidentReport,
  incidentReportSchema,
  type IncidentStatusUpdate,
  incidentStatusUpdateSchema,
  vehicleIdSchema,
} from '@road-safety/contracts';
import { z } from 'zod';
import { Roles } from '../auth/access/auth.decorators.js';
import { OwnVehicleGuard } from '../auth/access/own-vehicle.guard.js';
import { IncidentsService } from './incidents.service.js';

@ApiTags('Incidents')
@ApiBearerAuth()
@Controller()
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  /** A driver, or the crash detection on their phone, reports an incident. */
  @Roles('DRIVER')
  @UseGuards(OwnVehicleGuard)
  @Post('vehicles/:vehicleId/incidents')
  @HttpCode(202)
  async report(
    @Param('vehicleId', { schema: vehicleIdSchema }) vehicleId: string,
    @Body({ schema: incidentReportSchema }) report: IncidentReport,
  ): Promise<void> {
    await this.incidents.report(vehicleId, report);
  }

  /** An operator acknowledges or resolves an incident. */
  @Roles('OPERATOR')
  @Patch('incidents/:incidentId/status')
  changeStatus(
    @Param('incidentId', { schema: z.uuid() }) incidentId: string,
    @Body({ schema: incidentStatusUpdateSchema }) { status }: IncidentStatusUpdate,
  ): Promise<Incident> {
    return this.incidents.changeStatus(incidentId, status);
  }
}
