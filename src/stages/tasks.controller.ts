import { Controller, Get, Param } from '@nestjs/common';
import { StagesService } from './stages.service';

@Controller('tasks')
export class TasksController {
  constructor(private stages: StagesService) {}

  @Get(':taskId')
  async getTask(@Param('taskId') taskId: string) {
    const data = await this.stages.getTaskByTaskId(taskId);
    return { code: 0, data };
  }
}
