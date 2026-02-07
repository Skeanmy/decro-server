import { Module } from '@nestjs/common';
import { FamiliesController } from './families.controller';
import { FamiliesService } from './families.service';
import { FamiliesProgressService } from './families-progress.service';
import { FamiliesTodoService } from './families-todo.service';
import { TrophiesModule } from '../trophies/trophies.module';

@Module({
  imports: [TrophiesModule],
  controllers: [FamiliesController],
  providers: [FamiliesService, FamiliesProgressService, FamiliesTodoService],
  exports: [FamiliesService, FamiliesProgressService, FamiliesTodoService],
})
export class FamiliesModule {}
