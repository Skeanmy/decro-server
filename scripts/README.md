# 脚本说明

## 同步关卡详情到数据库（taskDocs → Task 表）

脚本会**通过子进程加载 miniapp 的 taskDocs**（`configMap`，即 1-1、1-2、3-1 等），将序列化后的对象按 `taskId` 写入数据库，与前端使用同一份数据源，保证两边一致。

### 使用方式

在 **server 目录**下执行一条命令即可：

```bash
cd server
pnpm run import-task-docs
```

脚本会：

1. 在项目内找到 `miniapp` 目录，执行 `npx ts-node scripts/export-task-docs.ts`
2. 该脚本加载 `miniapp/src/components/details/taskDocs` 中的 `getTaskConfig`，按 taskId 取出 `showLink`、`contentList`、`mediaConfig` 并输出 JSON 到 stdout
3. 主脚本解析 stdout，按 `taskId` 更新 Task 表的 `showLink`、`contentList`、`mediaConfig`

若某 `taskId` 在数据库中不存在会跳过并给出提示。miniapp 需与 server 处于同一仓库下（如 `zhuangxiubao/miniapp`、`zhuangxiubao/server`），且 miniapp 已安装依赖（含 ts-node）。

### 前端兜底

详情页在请求关卡详情接口失败时，会自动使用本地 taskDocs（`getTaskConfig` / `getMediaConfig`）做兜底，数据与脚本写入库的内容一致。
