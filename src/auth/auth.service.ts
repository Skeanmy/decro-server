import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';

const WX_URL = 'https://api.weixin.qq.com/sns/jscode2session';

export interface WxLoginResult {
  openid: string;
  session_key: string;
  unionid?: string;
}

export interface ProfileUpdate {
  nickname?: string;
  avatar?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async code2session(code: string): Promise<WxLoginResult | null> {
    const appId = this.config.get<string>('WECHAT_APP_ID');
    const appSecret = this.config.get<string>('WECHAT_APP_SECRET');
    if (!appId || !appSecret) {
      return null;
    }
    const { data } = await axios.get<WxLoginResult & { errcode?: number; errmsg?: string }>(
      WX_URL,
      {
        params: { appid: appId, secret: appSecret, js_code: code, grant_type: 'authorization_code' },
      },
    );
    if (data.errcode) {
      return null;
    }
    return { openid: data.openid, session_key: data.session_key, unionid: data.unionid };
  }

  async wxLogin(dto: { code: string; nickname?: string; avatar?: string }) {
    const wx = await this.code2session(dto.code);
    if (!wx) {
      return null;
    }
    let user = await this.prisma.user.findUnique({ where: { openid: wx.openid } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          openid: wx.openid,
          unionid: wx.unionid ?? undefined,
          sessionKey: wx.session_key,
          nickname: dto.nickname ?? '微信用户',
          avatar: dto.avatar ?? undefined,
        },
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          sessionKey: wx.session_key,
          ...(dto.nickname != null && { nickname: dto.nickname }),
          ...(dto.avatar != null && { avatar: dto.avatar }),
        },
      });
    }
    const token = this.jwt.sign({ sub: user.id });
    return { token, user: this.sanitizeUser(user) };
  }

  async updateProfile(userId: string, dto: ProfileUpdate) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.nickname != null && { nickname: dto.nickname }),
        ...(dto.avatar != null && { avatar: dto.avatar }),
      },
    });
    return this.sanitizeUser(user);
  }

  sanitizeUser(user: { id: string; nickname: string | null; avatar: string | null }) {
    return { id: user.id, nickname: user.nickname ?? undefined, avatar: user.avatar ?? undefined };
  }
}
