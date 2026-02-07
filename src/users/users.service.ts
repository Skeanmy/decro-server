import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nickname: true, avatar: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      nickname: user.nickname ?? undefined,
      avatar: user.avatar ?? undefined,
    };
  }
}
