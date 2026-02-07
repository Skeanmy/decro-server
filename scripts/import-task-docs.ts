/**
 * 通过子进程加载 miniapp 的 taskDocs（configMap），将序列化结果按 taskId 写入数据库。
 * 数据源与前端一致，保证两边数据一致。
 *
 * 在 server 目录下执行：pnpm run import-task-docs
 */
import { PrismaClient } from '@prisma/client'
import { execSync } from 'child_process'
import * as path from 'path'

const prisma = new PrismaClient()

interface TaskDocEntry {
  showLink: boolean
  contentList: unknown
  mediaConfig: object
}

function loadTaskDocsFromMiniapp(): Record<string, TaskDocEntry> {
  const miniappDir = path.join(__dirname, '../../miniapp')
  try {
    const stdout = execSync(`npx ts-node scripts/export-task-docs.ts`, {
      cwd: miniappDir,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
    })
    return JSON.parse(stdout) as Record<string, TaskDocEntry>
  } catch (e) {
    console.error('加载 miniapp taskDocs 失败，请确保在项目根下 miniapp 目录存在且已安装依赖。', e)
    throw e
  }
}

async function main() {
  console.log('正在从 miniapp taskDocs 加载数据…')
  const data = loadTaskDocsFromMiniapp()
  const ids = Object.keys(data)
  console.log('已加载关卡:', ids.join(', '))

  for (const [taskId, entry] of Object.entries(data)) {
    const updated = await prisma.task.updateMany({
      where: { taskId },
      data: {
        showLink: entry.showLink,
        contentList: entry.contentList as object,
        mediaConfig: entry.mediaConfig,
      },
    })
    if (updated.count > 0) {
      console.log(`已更新关卡 ${taskId}`)
    } else {
      console.warn(`关卡 ${taskId} 在数据库中不存在，已跳过`)
    }
  }
  console.log('同步完成')
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
