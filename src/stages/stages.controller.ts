import { Controller, Get, Param, Query } from '@nestjs/common';
import { StagesService } from './stages.service';

@Controller('stages')
export class StagesController {
  constructor(private stages: StagesService) {}

  @Get()
  async getStages(@Query('familyId') familyId?: string) {
    const data = await this.stages.getStages(familyId);
    return { code: 0, data };
  }

  @Get('tasks/:taskId')
  async getTask(@Param('taskId') taskId: string) {
    const data = await this.stages.getTaskByTaskId(taskId);
    return { code: 0, data };
  }
}
