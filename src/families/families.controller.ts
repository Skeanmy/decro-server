import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { FamiliesService } from './families.service';
import { FamiliesProgressService } from './families-progress.service';
import { FamiliesTodoService } from './families-todo.service';
import { TrophiesService } from '../trophies/trophies.service';
import { CreateFamilyDto } from './dto/create-family.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';

@Controller('families')
@UseGuards(JwtAuthGuard)
export class FamiliesController {
  constructor(
    private families: FamiliesService,
    private progress: FamiliesProgressService,
    private todo: FamiliesTodoService,
    private trophies: TrophiesService,
  ) {}

  @Post()
  async create(@CurrentUser() user: { userId: string }, @Body() dto: CreateFamilyDto) {
    const data = await this.families.create(user.userId, dto);
    return { code: 0, data };
  }

  @Get()
  async findMy(@CurrentUser() user: { userId: string }) {
    const data = await this.families.findMyFamilies(user.userId);
    return { code: 0, data };
  }

  @Get(':id/trophies')
  async getTrophies(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.trophies.getFamilyTrophies(id, user.userId);
    return { code: 0, data };
  }

  @Post(':id/trophies/:trophyId/unlock')
  async unlockTrophy(
    @Param('id') id: string,
    @Param('trophyId') trophyId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { unlockType: 'AD' | 'PAY' },
  ) {
    await this.trophies.unlockTrophy(id, trophyId, user.userId, body.unlockType);
    return { code: 0, data: { success: true } };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.families.findOne(id, user.userId);
    return { code: 0, data };
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdateFamilyDto,
  ) {
    const data = await this.families.update(id, user.userId, dto);
    return { code: 0, data };
  }

  @Post(':id/join')
  async join(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.families.join(id, user.userId);
    return { code: 0, data };
  }

  @Post(':id/leave')
  async leave(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.families.leave(id, user.userId);
    return { code: 0, data };
  }

  @Delete(':id/members/:userId')
  async removeMember(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: { userId: string },
  ) {
    const data = await this.families.removeMember(id, targetUserId, user.userId);
    return { code: 0, data };
  }

  @Get(':id/progress')
  async getProgress(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.progress.getProgress(id, user.userId);
    return { code: 0, data };
  }

  @Put(':id/progress/:taskId')
  async setProgress(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { completed: boolean; taskOutput?: object },
  ) {
    const data = await this.progress.setProgress(id, taskId, user.userId, body);
    return { code: 0, data };
  }

  @Get(':id/tasks/:taskId/todo')
  async getTodo(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { userId: string },
  ) {
    const data = await this.todo.getTodoPackage(id, taskId, user.userId);
    return { code: 0, data };
  }

  @Put(':id/tasks/:taskId/todo')
  async saveTodo(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { title?: string; groups: unknown[] },
  ) {
    const data = await this.todo.saveTodoPackage(id, taskId, user.userId, {
      title: body.title,
      groups: (Array.isArray(body.groups) ? body.groups : []) as import('./families-todo.service').TodoGroupDto[],
    });
    return { code: 0, data };
  }
}
