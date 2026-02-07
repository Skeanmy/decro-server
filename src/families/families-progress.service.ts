import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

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

function ensureStringArray(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter((x): x is string => typeof x === "string");
}

@Injectable()
export class FamiliesProgressService {
  constructor(private prisma: PrismaService) {}

  async getProgress(familyId: string, userId: string) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    if (!isMember(family.members as MemberItem[], userId))
      throw new ForbiddenException("非家庭成员");
    const list = await this.prisma.taskProgress.findMany({
      where: { familyId },
    });
    return list.map((p) => {
      const ids = ensureStringArray(p.completedByUserIds);
      return {
        taskId: p.taskId,
        completed: ids.length > 0,
        completedByUserIds: ids,
        taskOutput: p.taskOutput,
      };
    });
  }

  async setProgress(
    familyId: string,
    taskId: string,
    userId: string,
    payload: { completed: boolean; taskOutput?: object },
  ) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    if (!isMember(family.members as MemberItem[], userId))
      throw new ForbiddenException("非家庭成员");
    const task = await this.prisma.task.findUnique({ where: { taskId } });
    if (!task) throw new NotFoundException("关卡不存在");
    const existing = await this.prisma.taskProgress.findUnique({
      where: { familyId_taskId: { familyId, taskId } },
    });
    const currentIds = ensureStringArray(existing?.completedByUserIds ?? []);
    if (payload.completed === false) {
      if (!currentIds.includes(userId)) {
        throw new ForbiddenException("仅完成者可取消自己的完成状态");
      }
    }
    let nextIds: string[];
    if (payload.completed) {
      nextIds = currentIds.includes(userId)
        ? currentIds
        : [...currentIds, userId];
    } else {
      nextIds = currentIds.filter((id) => id !== userId);
    }
    const completed = nextIds.length > 0;
    const data = await this.prisma.taskProgress.upsert({
      where: { familyId_taskId: { familyId, taskId } },
      create: {
        familyId,
        taskId,
        completedByUserIds: nextIds as unknown as object,
        taskOutput: (payload.taskOutput as object) ?? undefined,
      },
      update: {
        completedByUserIds: nextIds as unknown as object,
        ...(payload.taskOutput !== undefined && {
          taskOutput: payload.taskOutput as object,
        }),
      },
    });
    return data;
  }
}
