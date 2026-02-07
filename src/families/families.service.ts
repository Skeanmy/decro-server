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

function isAdmin(members: unknown, userId: string): boolean {
  if (!Array.isArray(members)) return false;
  const m = (members as MemberItem[]).find((x) => x.userId === userId);
  return m?.isAdmin === true;
}

@Injectable()
export class FamiliesService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    payload: { name: string; houseType: string; area: number; budget?: number },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nickname: true, avatar: true },
    });
    if (!user) throw new ForbiddenException();
    const members: MemberItem[] = [{ userId: user.id, isAdmin: true }];
    return this.prisma.family.create({
      data: {
        name: payload.name,
        houseType: payload.houseType,
        area: payload.area,
        budget: payload.budget ?? undefined,
        creatorId: userId,
        members: members as unknown as object,
      },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }

  async findOne(id: string, userId: string) {
    const family = await this.prisma.family.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    if (!isMember(family.members as MemberItem[], userId))
      throw new ForbiddenException("非家庭成员");
    return family;
  }

  async findMyFamilies(userId: string) {
    const created = await this.prisma.family.findMany({
      where: { creatorId: userId },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const allOthers = await this.prisma.family.findMany({
      where: { NOT: { creatorId: userId } },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const joined = allOthers.filter((f) =>
      isMember(f.members as MemberItem[], userId),
    );
    return [...created, ...joined];
  }

  async update(
    id: string,
    userId: string,
    payload: {
      name?: string;
      houseType?: string;
      area?: number;
      budget?: number;
      members?: MemberItem[];
    },
  ) {
    const family = await this.prisma.family.findUnique({ where: { id } });
    if (!family) throw new NotFoundException("家庭不存在");
    if (!isMember(family.members as MemberItem[], userId))
      throw new ForbiddenException("非家庭成员");
    const data: Record<string, unknown> = {};
    if (payload.name != null) data.name = payload.name;
    if (payload.houseType != null) data.houseType = payload.houseType;
    if (payload.area != null) data.area = payload.area;
    if (payload.budget != null) data.budget = payload.budget;
    if (payload.members != null) data.members = payload.members;
    return this.prisma.family.update({
      where: { id },
      data: data as object,
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }

  async join(familyId: string, userId: string) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    const members = (family.members as MemberItem[]) || [];
    if (members.some((m) => m.userId === userId)) {
      return this.prisma.family.findUnique({
        where: { id: familyId },
        include: {
          creator: { select: { id: true, nickname: true, avatar: true } },
        },
      });
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nickname: true, avatar: true },
    });
    if (!user) throw new ForbiddenException();
    const newMembers = [
      ...members,
      {
        userId: user.id,
        nickname: user.nickname ?? undefined,
        avatar: user.avatar ?? undefined,
        isAdmin: false,
      },
    ];
    return this.prisma.family.update({
      where: { id: familyId },
      data: { members: newMembers as unknown as object },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }

  async leave(familyId: string, userId: string) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    if (family.creatorId === userId)
      throw new ForbiddenException("创建者不能退出，可解散或转移");
    const members = (family.members as MemberItem[]) || [];
    const next = members.filter((m) => m.userId !== userId);
    if (next.length === members.length)
      throw new ForbiddenException("您不是该家庭成员");
    return this.prisma.family.update({
      where: { id: familyId },
      data: { members: next as unknown as object },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }

  async removeMember(
    familyId: string,
    targetUserId: string,
    operatorId: string,
  ) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
    });
    if (!family) throw new NotFoundException("家庭不存在");
    if (!isAdmin(family.members, operatorId) && family.creatorId !== operatorId)
      throw new ForbiddenException("无权限");
    const members = (family.members as MemberItem[]) || [];
    const target = members.find((m) => m.userId === targetUserId);
    if (!target) throw new NotFoundException("该用户不是家庭成员");
    if (target.isAdmin || family.creatorId === targetUserId)
      throw new ForbiddenException("不能移除创建者/管理员");
    const next = members.filter((m) => m.userId !== targetUserId);
    return this.prisma.family.update({
      where: { id: familyId },
      data: { members: next as unknown as object },
      include: {
        creator: { select: { id: true, nickname: true, avatar: true } },
      },
    });
  }
}
