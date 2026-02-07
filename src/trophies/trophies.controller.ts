import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { TrophiesService } from './trophies.service';

@Controller('trophies')
@UseGuards(JwtAuthGuard)
export class TrophiesController {
  constructor(private trophies: TrophiesService) {}

  @Get(':id/download')
  async download(@Param('id') id: string, @CurrentUser() user: { userId: string }) {
    const data = await this.trophies.getDownloadUrl(id, user.userId);
    return { code: 0, data };
  }
}
