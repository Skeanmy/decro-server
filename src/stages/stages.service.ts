import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

function ensureStringArray(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter((x): x is string => typeof x === "string");
}

@Injectable()
export class StagesService {
  constructor(private prisma: PrismaService) {}

  async getStages(familyId?: string) {
    const stages = await this.prisma.stage.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        tasks: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!familyId) {
      return stages.map((s) => ({
        id: s.id,
        title: s.title,
        sortOrder: s.sortOrder,
        tasks: s.tasks.map((t) => ({
          taskId: t.taskId,
          taskTitle: t.title,
          taskProps: t.taskProps,
          completed: false,
          completedByUserIds: [] as string[],
          completedByUsers: [] as {
            userId: string;
            nickname?: string;
            avatar?: string;
          }[],
          taskOutput: {},
        })),
        finished: false,
      }));
    }
    const progressList = await this.prisma.taskProgress.findMany({
      where: { familyId },
    });
    const allUserIds = new Set<string>();
    progressList.forEach((p) => {
      ensureStringArray(p.completedByUserIds).forEach((id) =>
        allUserIds.add(id),
      );
    });
    const users =
      allUserIds.size > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: Array.from(allUserIds) } },
            select: { id: true, nickname: true, avatar: true },
          })
        : [];
    const userMap = new Map(
      users.map((u) => [
        u.id,
        {
          userId: u.id,
          nickname: u.nickname ?? undefined,
          avatar: u.avatar ?? undefined,
        },
      ]),
    );
    const progressMap = new Map(progressList.map((p) => [p.taskId, p]));
    return stages.map((s) => {
      const tasks = s.tasks.map((t) => {
        const prog = progressMap.get(t.taskId);
        const completedByUserIds = ensureStringArray(
          prog?.completedByUserIds ?? [],
        );
        const completed = completedByUserIds.length > 0;
        const completedByUsers = completedByUserIds
          .map((id) => userMap.get(id))
          .filter(Boolean) as {
          userId: string;
          nickname?: string;
          avatar?: string;
        }[];
        return {
          taskId: t.taskId,
          taskTitle: t.title,
          taskProps: t.taskProps,
          completed,
          completedByUserIds,
          completedByUsers,
          taskOutput: (prog?.taskOutput as object) ?? {},
        };
      });
      const allCompleted = tasks.length > 0 && tasks.every((t) => t.completed);
      return {
        id: s.id,
        title: s.title,
        sortOrder: s.sortOrder,
        tasks,
        finished: allCompleted,
      };
    });
  }

  async getTaskByTaskId(taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { taskId },
      include: { stage: { select: { id: true, title: true } } },
    });
    if (!task) throw new NotFoundException("关卡不存在");
    return {
      taskId: task.taskId,
      title: task.title,
      taskProps: task.taskProps,
      stageId: task.stageId,
      stageTitle: task.stage?.title,
      showLink: task.showLink ?? false,
      contentList: task.contentList,
      mediaConfig: task.mediaConfig,
    };
  }
}
