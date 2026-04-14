# 一年级数学剧情冒险（Web）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一款面向一年级上学期数学的“剧情冒险式”Web学习游戏：孩子动手操作→系统即时反馈→复练纠错→掌握度记录；支持家长账号、多孩子档案、限时、分享与点赞（互踩仅家长端开关且默认关闭）。

**Architecture:** Next.js 作为应用壳（路由/账号/家长端/分享页），Phaser 作为小游戏运行时（关卡场景/动画/交互），Supabase 提供 Auth + Postgres + Storage。内容（岛/关卡/题目生成/纠错文案/奖励）配置化（JSON），客户端运行题目生成与判定；服务端负责账户、进度、分享、审计与风控。

**Tech Stack:** Next.js 15（App Router）、TypeScript、Phaser 3、Supabase（Auth/Postgres/Storage）、Zod、Playwright、Vitest、Tailwind（可选）、Vercel（可选部署）

---

## 0. 范围与里程碑

### MVP（两周）验收标准
- 地图主界面（6岛占位）可进入 **数感岛**
- 数感岛至少 3 关可玩（建议先做：数数/一一对应/比较符号）
- 每关具备：动手交互、即时反馈、错因提示、立即复练、掉落奖励
- 家长账号（简版）+ 多孩子档案（创建/切换）
- 家长端：今日时长、掌握度概览、错题口袋（最简）
- 限时：每日总时长、单次时长、休息间隔、夜间禁玩（本地强制 + 服务端记录）
- 分享：生成成绩卡页面（链接）+ 点赞（孩子端仅点赞；互踩家长端开关默认关闭）

### 后续扩展（预留接口，不在MVP强制）
- 老师端：班级、作业、出题、批改、评价（先预留API路由与数据表字段）

---

## 1. 代码结构（先定边界，避免“越做越乱”）

**创建/修改的文件结构（建议）：**

```
apps/
  web/
    app/
      (public)/
        page.tsx                         # 公开主页/落地页
      auth/
        callback/page.tsx                # Supabase OAuth 回调
        login/page.tsx                   # 登录
      play/
        page.tsx                         # 游戏入口（地图）
      play/island/[islandId]/page.tsx    # 岛屿关卡选择
      play/level/[levelId]/page.tsx      # Phaser Canvas 容器页
      parent/
        page.tsx                         # 家长总览
        kids/page.tsx                    # 孩子档案管理
        limits/page.tsx                  # 限时设置
        mistakes/page.tsx                # 错题口袋
      share/[shareId]/page.tsx           # 分享成绩卡页（公开只读）
      api/
        progress/route.ts                # 进度上报（鉴权）
        likes/route.ts                   # 点赞（可公开或弱鉴权）
        share/route.ts                   # 创建分享卡（鉴权）
        parent-settings/route.ts         # 家长设置（限时/互踩开关）
    src/
      game/
        phaser/
          createGame.ts                  # 创建 Phaser.Game
          scenes/
            BootScene.ts
            MapScene.ts                  # 地图（可先用React实现，后再迁移到Phaser）
            LevelScene.ts                # 通用关卡场景壳（装载关卡配置）
          levels/
            registry.ts                  # levelId -> level module
            templates/
              CountingLevel.ts           # 数数模板（MVP）
              MatchingLevel.ts           # 一一对应模板（MVP）
              CompareLevel.ts            # 比较符号模板（MVP）
        content/
          islands.json                   # 6岛配置（主题/解锁）
          levels.json                    # 关卡列表（8关/岛的编排）
          level-defs/
            counting-001.json            # 单关配置
            matching-001.json
            compare-001.json
        engine/
          mastery.ts                     # 掌握度计算
          grading.ts                     # 判定/评分（正确、用时、连对）
          rewards.ts                     # 掉落计算
          mistakeBank.ts                 # 错题口袋结构与合并策略
      lib/
        supabase/
          client.ts                      # 浏览器端 supabase client
          server.ts                      # 服务器端 supabase client
          auth.ts                        # 获取 session/user
        schemas/
          progress.ts                    # Zod：进度上报/关卡结果
          parentSettings.ts              # Zod：限时/互踩开关
      ui/
        Shell.tsx                        # 基础壳（顶部导航/退出/家长入口）
        KidSwitcher.tsx                  # 孩子切换
        ProgressBadge.tsx                # 星星/徽章组件
        TimerGuard.tsx                   # 限时守卫（前端强制）
    tests/
      e2e/
        smoke.spec.ts                    # Playwright 冒烟
      unit/
        mastery.test.ts                  # Vitest：掌握度
        rewards.test.ts                  # Vitest：掉落
```

**原则：**
- React 负责“页面/账号/家长端”，Phaser 负责“可玩交互”。
- “内容”与“引擎”分离：`content/*.json` 是课程，`engine/*` 是规则，`phaser/scenes` 是表现层。
- 任何新增关卡优先“配配置 + 复用模板”，避免每关写一套代码。

---

## 2. 数据库与权限（Supabase）

### 表（最小集合）
1) `profiles`
- `id uuid pk`（= auth.users.id）
- `display_name text`
- `created_at timestamptz`

2) `kids`
- `id uuid pk`
- `parent_id uuid fk -> profiles.id`
- `nickname text`
- `avatar_seed text`
- `created_at timestamptz`

3) `progress_events`
- `id uuid pk`
- `kid_id uuid fk`
- `level_id text`
- `island_id text`
- `result jsonb`（含正确率、用时、错题、掌握度增量）
- `created_at timestamptz`

4) `kid_mastery`
- `kid_id uuid fk`
- `concept_id text`（如 `counting.one_to_one`, `compare.symbols`）
- `score int`（0-100）
- `updated_at timestamptz`
- `pk (kid_id, concept_id)`

5) `parent_settings`
- `parent_id uuid pk`
- `daily_minutes int`
- `session_minutes int`
- `break_minutes int`
- `quiet_hours jsonb`（如 `{start:"21:00", end:"07:00"}`）
- `enable_dislike boolean default false`（互踩开关：默认 false）

6) `shares`
- `id uuid pk`
- `kid_id uuid fk`
- `payload jsonb`（成绩卡内容：岛/关/星数/徽章）
- `created_at timestamptz`
- `expires_at timestamptz null`

7) `likes`
- `id uuid pk`
- `share_id uuid fk`
- `created_at timestamptz`
- （可选）`fingerprint_hash text`（防刷）

### RLS（要点）
- `kids/parent_settings/kid_mastery/progress_events/shares`：仅 `parent_id == auth.uid()` 可读写
- `shares` 的 `payload` 对公众可读（分享页需要）
- `likes`：允许匿名插入但必须满足简单限流（后续可加边缘函数/验证码）

---

## 3. 关卡与题目生成（MVP先做3种模板）

### 通用关卡协议（TypeScript）
每个关卡模板实现以下接口（以最小可用为准）：
- `generateTask(seed, difficulty) -> Task`
- `render(scene, task) -> void`
- `grade(task, userAction) -> GradeResult`
- `explain(task, gradeResult) -> {title, tip, retryTask?}`（错因提示 + 复练）
- `toProgressEvent(gradeResult) -> ProgressEventPayload`

### 关卡模板（MVP）
1) `CountingLevel`（数数/一一对应基础）
- 操作：拖拽物体进篮子，实时计数
- 易错：漏/重（给“点数法”提示）

2) `MatchingLevel`（一一对应）
- 操作：拖拽配对（小朋友-气球/杯子-盖子）
- 易错：凭感觉不对应（强制配对完成后才能提交）

3) `CompareLevel`（比较 + 符号）
- 操作：先一一对应显示差异，再选择 > < =
- 易错：符号方向（提供“张口对大数”动画口诀）

---

## 4. 掌握度/奖励/错题口袋（规则明确，方便测试）

### 掌握度（mastery）
- 输入：`accuracy`（0-1）、`avg_time_ms`、`streak`（连对）、`mistake_tags`（易错类型）
- 输出：`delta`（-5..+8）
- 更新：`newScore = clamp(old + delta, 0, 100)`

### 奖励（rewards）
- 规则：首次通关必掉“碎片”，高表现概率掉“像素贴纸”
- 掉落与表现挂钩：A(>=90%且用时低) > B > C

### 错题口袋（mistakeBank）
- 保存结构：`{conceptId, mistakeTag, taskSnapshot, createdAt}`
- 合并策略：同 `conceptId+mistakeTag` 只保留最近 N 条（N=20）

---

## 5. 前端页面流与状态

### 页面流（MVP）
- `/auth/login` 登录
- `/play` 地图（6岛）
- `/play/island/:islandId` 关卡列表（8关占位，先开放3关）
- `/play/level/:levelId` 进入 Phaser
- `/parent` 家长总览
- `/parent/kids` 孩子档案
- `/parent/limits` 限时设置
- `/share/:shareId` 分享页

### 限时守卫（TimerGuard）
- 客户端强制：到时弹“回营地休息”并退出关卡
- 服务端记录：`progress_events` 也记录时长，避免篡改

---

## 6. 测试策略（必须可跑、可验收）

### 单元测试（Vitest）
- `mastery.test.ts`：不同正确率/用时/连对组合的 delta
- `rewards.test.ts`：同 seed 下掉落可预测（可控随机）

### E2E（Playwright）
- `smoke.spec.ts`：
  - 登录（可使用测试账号/或 bypass）
  - 进入 play → 进入数感岛 → 打开关卡页（canvas存在）
  - 完成一局（用最小交互）→ 看到“通关/掉落”UI

---

## 7. 任务拆解（可逐任务实现 & 频繁提交）

### Task 1：初始化项目与依赖
**Files:**
- Create: `apps/web/*`（Next.js 项目）
- Create: `apps/web/package.json`

- [ ] Step 1: 初始化 Next.js（TypeScript）
Run:
```bash
cd /workspace
npx create-next-app@latest apps/web --ts --eslint --app --no-tailwind --src-dir --import-alias "@/*"
```

- [ ] Step 2: 安装依赖（Phaser + Supabase + Zod + 测试）
Run:
```bash
cd /workspace/apps/web
npm i phaser @supabase/supabase-js zod
npm i -D vitest @vitest/ui jsdom playwright
```

- [ ] Step 3: Playwright 初始化
Run:
```bash
cd /workspace/apps/web
npx playwright install
```

- [ ] Step 4: 提交
```bash
git add .
git commit -m "chore: bootstrap web app with phaser + supabase + tests"
```

### Task 2：Supabase 项目与表结构（SQL + RLS）
**Files:**
- Create: `apps/web/supabase/schema.sql`
- Create: `apps/web/supabase/rls.sql`

- [ ] Step 1: 写 `schema.sql`（建表）
- [ ] Step 2: 写 `rls.sql`（策略）
- [ ] Step 3: 在 Supabase 控制台执行 SQL 并创建测试账号
- [ ] Step 4: 提交

> 注：此任务需要你提供 Supabase 项目 URL 与 anon key（放到 `.env.local`），或我先用占位环境变量跑通本地 UI。

### Task 3：认证与孩子档案（家长账号 MVP）
**Files:**
- Create: `apps/web/src/lib/supabase/client.ts`
- Create: `apps/web/src/lib/supabase/server.ts`
- Create: `apps/web/src/lib/supabase/auth.ts`
- Create: `apps/web/app/auth/login/page.tsx`
- Create: `apps/web/app/parent/kids/page.tsx`
- Create: `apps/web/src/ui/KidSwitcher.tsx`

- [ ] Step 1: Zod schema：Kid/Profile
- [ ] Step 2: 登录页（邮箱魔法链接或OAuth二选一）
- [ ] Step 3: Kids CRUD（最简：创建/列表/选择当前孩子）
- [ ] Step 4: E2E 冒烟：能进入 parent/kids
- [ ] Step 5: 提交

### Task 4：内容系统骨架（6岛 + 8关/岛占位）
**Files:**
- Create: `apps/web/src/game/content/islands.json`
- Create: `apps/web/src/game/content/levels.json`
- Create: `apps/web/src/game/content/level-defs/*.json`

- [ ] Step 1: 定义岛与关卡数据结构（JSON schema 文档可写在注释）
- [ ] Step 2: 填充数感岛前3关配置（counting/matching/compare）
- [ ] Step 3: 提交

### Task 5：游戏容器页 + Phaser 引擎启动
**Files:**
- Create: `apps/web/src/game/phaser/createGame.ts`
- Create: `apps/web/src/game/phaser/scenes/BootScene.ts`
- Create: `apps/web/src/game/phaser/scenes/LevelScene.ts`
- Create: `apps/web/app/play/level/[levelId]/page.tsx`

- [ ] Step 1: 在 Next 页面中挂载 canvas（client component）
- [ ] Step 2: 通过 URL 参数加载 `levelId` 配置
- [ ] Step 3: 显示“关卡标题/退出按钮/重试”
- [ ] Step 4: 提交

### Task 6：实现3个关卡模板（MVP可玩）
**Files:**
- Create: `apps/web/src/game/phaser/levels/templates/CountingLevel.ts`
- Create: `apps/web/src/game/phaser/levels/templates/MatchingLevel.ts`
- Create: `apps/web/src/game/phaser/levels/templates/CompareLevel.ts`
- Modify: `apps/web/src/game/phaser/levels/registry.ts`

- [ ] Step 1: Counting（拖拽入篮 + 计数 + 提交）
- [ ] Step 2: Matching（拖拽配对 + 完成校验）
- [ ] Step 3: Compare（先对应动画，再选符号）
- [ ] Step 4: 每关实现 explain() 返回【易错】纠错短句
- [ ] Step 5: 提交

### Task 7：进度上报 + 掌握度 + 错题口袋（最简闭环）
**Files:**
- Create: `apps/web/src/game/engine/grading.ts`
- Create: `apps/web/src/game/engine/mastery.ts`
- Create: `apps/web/src/game/engine/mistakeBank.ts`
- Create: `apps/web/src/lib/schemas/progress.ts`
- Create: `apps/web/app/api/progress/route.ts`

- [ ] Step 1: 前端完成关卡后生成 ProgressEventPayload
- [ ] Step 2: API 写入 progress_events 并更新 kid_mastery
- [ ] Step 3: 单测 mastery delta
- [ ] Step 4: 提交

### Task 8：限时系统（家长端设置 + 孩子端强制）
**Files:**
- Create: `apps/web/src/ui/TimerGuard.tsx`
- Create: `apps/web/app/parent/limits/page.tsx`
- Create: `apps/web/src/lib/schemas/parentSettings.ts`
- Create: `apps/web/app/api/parent-settings/route.ts`

- [ ] Step 1: 家长端配置并保存到 parent_settings
- [ ] Step 2: play/level 页面读取设置，触发“回营地休息”
- [ ] Step 3: 提交

### Task 9：分享与点赞（互踩仅家长端开关，默认关）
**Files:**
- Create: `apps/web/app/api/share/route.ts`
- Create: `apps/web/app/share/[shareId]/page.tsx`
- Create: `apps/web/app/api/likes/route.ts`
- (Optional) Create: `apps/web/app/parent/settings/page.tsx`（互踩开关）

- [ ] Step 1: 创建 share（存 payload）
- [ ] Step 2: share 页展示成绩卡 + 点赞按钮
- [ ] Step 3: 点赞限流（最简：同IP/指纹 N 分钟一次）
- [ ] Step 4: 互踩开关仅在家长端配置，且 share 页默认不展示踩
- [ ] Step 5: 提交

### Task 10：地图与关卡选择页（React版先行）
**Files:**
- Create: `apps/web/app/play/page.tsx`
- Create: `apps/web/app/play/island/[islandId]/page.tsx`

- [ ] Step 1: 地图页展示6岛（锁/解锁）
- [ ] Step 2: 岛页展示8关（前三关可进入）
- [ ] Step 3: E2E：从 play → island → level 成功进入并完成一局
- [ ] Step 4: 提交

---

## 8. 自检清单（实现前确认）
- 无“TODO/TBD”占位
- 关卡模板可复用，新增关卡优先写配置
- 孩子端不出现负面社交（互踩默认关且家长端可控）
- 任何公开分享页不暴露敏感信息（仅昵称/头像种子）

---

## 9. 执行方式选择

计划已写完并保存到：
`docs/superpowers/plans/2026-04-11-grade1-math-adventure-web-implementation-plan.md`

两种执行方式你选一个：
1) **Subagent-Driven（推荐）**：我按任务逐个派子代理实现，每任务我审核一次
2) **Inline Execution**：我在当前会话按任务顺序直接实现（适合快速推进）

