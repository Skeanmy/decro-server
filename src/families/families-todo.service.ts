import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type MemberItem = {
  userId: string;
  nickname?: string;
  avatar?: string;
  isAdmin: boolean;
};

function isMember(members: unknown, userId: string): boolean {
  if (!Array.isArray(members)) return false;
  return (members as MemberItem[]).some((m) => m.userId === userId);
}

export interface TodoGroupDto {
  id: string;
  category: string;
  title: string;
  items: unknown[];
}

export interface TodoPackagePayload {
  title?: string;
  groups: TodoGroupDto[];
}

@Injectable()
export class FamiliesTodoService {
  constructor(private prisma: PrismaService) {}

  async getTodoPackage(
    familyId: string,
    taskId: string,
    userId: string,
  ): Promise<{ title?: string; groups: TodoGroupDto[] } | null> {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException('家庭不存在');
    if (!isMember(family.members as MemberItem[], userId)) {
      throw new ForbiddenException('非家庭成员');
    }
    const pkg = await this.prisma.todoPackage.findUnique({
      where: {
        familyId_taskId: { familyId, taskId },
      },
    });
    if (!pkg) return null;
    const groups = Array.isArray(pkg.groups) ? (pkg.groups as TodoGroupDto[]) : [];
    return {
      ...(pkg.title != null && { title: pkg.title }),
      groups,
    };
  }

  async saveTodoPackage(
    familyId: string,
    taskId: string,
    userId: string,
    payload: TodoPackagePayload,
  ): Promise<{ title?: string; groups: TodoGroupDto[] }> {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException('家庭不存在');
    if (!isMember(family.members as MemberItem[], userId)) {
      throw new ForbiddenException('非家庭成员');
    }
    const groups = Array.isArray(payload.groups) ? payload.groups : [];
    const pkg = await this.prisma.todoPackage.upsert({
      where: {
        familyId_taskId: { familyId, taskId },
      },
      create: {
        familyId,
        taskId,
        title: payload.title ?? null,
        groups: groups as unknown as object,
      },
      update: {
        title: payload.title ?? null,
        groups: groups as unknown as object,
      },
    });
    const outGroups = Array.isArray(pkg.groups) ? (pkg.groups as TodoGroupDto[]) : [];
    return {
      ...(pkg.title != null && { title: pkg.title }),
      groups: outGroups,
    };
  }
}
