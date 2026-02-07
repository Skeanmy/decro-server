import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type MemberItem = { userId: string; nickname?: string; avatar?: string; isAdmin: boolean };

function isMember(members: unknown, userId: string): boolean {
  if (!Array.isArray(members)) return false;
  return (members as MemberItem[]).some((m) => m.userId === userId);
}

function ensureStringArray(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter((x): x is string => typeof x === 'string');
}

function isTaskProgressCompleted(completedByUserIds: unknown): boolean {
  return ensureStringArray(completedByUserIds).length > 0;
}

@Injectable()
export class TrophiesService {
  constructor(private prisma: PrismaService) {}

  async getFamilyTrophies(familyId: string, userId: string) {
    const family = await this.prisma.family.findUnique({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    if (!isMember(family.members as MemberItem[], userId)) throw new ForbiddenException('非家庭成员');
    const stages = await this.prisma.stage.findMany({ orderBy: { sortOrder: 'asc' }, include: { tasks: true } });
    const progressList = await this.prisma.taskProgress.findMany({ where: { familyId } });
    const progressByTask = new Map(progressList.map((p) => [p.taskId, p]));
    const stageCompleted = (stageId: string) => {
      const stage = stages.find((s) => s.id === stageId);
      if (!stage || stage.tasks.length === 0) return false;
      return stage.tasks.every((t) => {
        const prog = progressByTask.get(t.taskId);
        return prog ? isTaskProgressCompleted(prog.completedByUserIds) : false;
      });
    };
    const trophies = await this.prisma.trophy.findMany({
      orderBy: [{ stageId: 'asc' }, { sortOrder: 'asc' }],
      include: { stage: { select: { id: true, title: true } } },
    });
    const unlocks = await this.prisma.trophyUnlock.findMany({
      where: { familyId },
    });
    const unlockSet = new Set(unlocks.map((u) => u.trophyId));
    return trophies.map((t) => {
      const stageDone = stageCompleted(t.stageId);
      const isBasic = t.type === 'BASIC';
      const unlocked = isBasic ? stageDone : stageDone || unlockSet.has(t.id);
      return {
        id: t.id,
        stageId: t.stageId,
        stageTitle: t.stage?.title,
        type: t.type,
        name: t.name,
        fileUrl: unlocked ? t.fileUrl : undefined,
        fileFormat: t.fileFormat,
        unlocked,
        unlockType: unlockSet.has(t.id) ? unlocks.find((u) => u.trophyId === t.id)?.unlockType : undefined,
      };
    });
  }

  async unlockTrophy(familyId: string, trophyId: string, userId: string, unlockType: 'AD' | 'PAY') {
    const family = await this.prisma.family.findUnique({ where: { id: familyId } });
    if (!family) throw new NotFoundException('家庭不存在');
    if (!isMember(family.members as MemberItem[], userId)) throw new ForbiddenException('非家庭成员');
    const trophy = await this.prisma.trophy.findUnique({ where: { id: trophyId } });
    if (!trophy) throw new NotFoundException('战利品不存在');
    await this.prisma.trophyUnlock.upsert({
      where: { familyId_trophyId: { familyId, trophyId } },
      create: { familyId, trophyId, unlockType, unlockedByUserId: userId },
      update: { unlockType, unlockedByUserId: userId, unlockedAt: new Date() },
    });
    return { success: true };
  }

  async getDownloadUrl(trophyId: string, userId: string) {
    const trophy = await this.prisma.trophy.findUnique({ where: { id: trophyId } });
    if (!trophy) throw new NotFoundException('战利品不存在');
    const created = await this.prisma.family.findMany({ where: { creatorId: userId }, select: { id: true } });
    const allOthers = await this.prisma.family.findMany({
      where: { NOT: { creatorId: userId } },
      select: { id: true, members: true },
    });
    const joined = allOthers.filter((f) => isMember(f.members, userId)).map((f) => f.id);
    const familyIds = [...created.map((f) => f.id), ...joined];
    if (familyIds.length === 0) throw new ForbiddenException('无权限');
    const unlocked = await this.prisma.trophyUnlock.findFirst({
      where: { trophyId, familyId: { in: familyIds } },
    });
    const stage = await this.prisma.stage.findUnique({
      where: { id: trophy.stageId },
      include: { tasks: { select: { taskId: true } } },
    });
    let stageDone = false;
    if (stage && stage.tasks.length > 0) {
      const taskIds = stage.tasks.map((t) => t.taskId);
      for (const fid of familyIds) {
        const progList = await this.prisma.taskProgress.findMany({
          where: { familyId: fid, taskId: { in: taskIds } },
        });
        const allCompleted =
          taskIds.length === progList.length &&
          progList.every((p) => isTaskProgressCompleted(p.completedByUserIds));
        if (allCompleted) {
          stageDone = true;
          break;
        }
      }
    }
    const canDownload = trophy.type === 'BASIC' ? stageDone : stageDone || !!unlocked;
    if (!canDownload) throw new ForbiddenException('未解锁该战利品');
    return { url: trophy.fileUrl };
  }
}
