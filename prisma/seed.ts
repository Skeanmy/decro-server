import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const stageTasks = [
  {
    title: "前期准备",
    sortOrder: 0,
    tasks: [
      {
        taskId: "1-1",
        title: "装修方式确定",
        taskProps: {},
        sortOrder: 0,
        showLink: false,
      },
      {
        taskId: "1-2",
        title: "收房验收要点",
        taskProps: { fieldName: "inspectionChecklist" },
        sortOrder: 1,
        showLink: false,
      },
      { taskId: "1-3", title: "装修风格确定", sortOrder: 2, showLink: false },
    ],
  },
  {
    title: "拆改开工",
    sortOrder: 1,
    tasks: [
      { taskId: "2-1", title: "墙体拆改规范", sortOrder: 0, showLink: false },
      { taskId: "2-2", title: "垃圾清运方案", sortOrder: 1, showLink: false },
      { taskId: "2-3", title: "开工仪式流程", sortOrder: 2, showLink: false },
    ],
  },
  {
    title: "水电改造",
    sortOrder: 2,
    tasks: [
      {
        taskId: "3-1",
        title: "为什么要进行水电改造？",
        sortOrder: 0,
        showLink: false,
      },
      { taskId: "3-2", title: "强弱电分离", sortOrder: 1, showLink: false },
      { taskId: "3-3", title: "插座点位", sortOrder: 2, showLink: false },
      { taskId: "3-4", title: "水路压力测试", sortOrder: 3, showLink: false },
    ],
  },
];

async function main() {
  const count = await prisma.stage.count();
  if (count > 0) {
    console.log("Stages already exist, skip seed");
    return;
  }
  for (const s of stageTasks) {
    const stage = await prisma.stage.create({
      data: { title: s.title, sortOrder: s.sortOrder },
    });
    for (const t of s.tasks) {
      await prisma.task.create({
        data: {
          taskId: t.taskId,
          stageId: stage.id,
          title: t.title,
          taskProps: t.taskProps ?? undefined,
          sortOrder: t.sortOrder,
          showLink: t.showLink ?? false,
        },
      });
    }
  }
  console.log("Seed done");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
