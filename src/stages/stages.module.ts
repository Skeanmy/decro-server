import { Module } from '@nestjs/common';
import { StagesController } from './stages.controller';
import { TasksController } from './tasks.controller';
import { StagesService } from './stages.service';

@Module({
  controllers: [StagesController, TasksController],
  providers: [StagesService],
  exports: [StagesService],
})
export class StagesModule {}
