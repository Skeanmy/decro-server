import { Body, Controller, Post, Put, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { WxLoginDto } from './dto/wx-login.dto';
import { ProfileDto } from './dto/profile.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('wx-login')
  async wxLogin(@Body() dto: WxLoginDto) {
    console.log('wx-login', dto);
    const result = await this.auth.wxLogin(dto);
    console.log('wx-login result', result);
    if (!result) {
      return { code: 401, message: '微信登录失败' };
    }
    return { code: 0, data: result };
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(@CurrentUser() user: { userId: string }, @Body() dto: ProfileDto) {
    const profile = await this.auth.updateProfile(user.userId, dto);
    return { code: 0, data: profile };
  }
}
