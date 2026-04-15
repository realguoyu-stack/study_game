---
name: "phaser-next-bridge"
description: "Generates standard React container for Phaser 3 in Next.js. Invoke when creating a new game level page or when Phaser causes hydration/overlap errors."
---

# 星际引擎桥接师 (Phaser-Next Bridge)

## 技能简介
当用户要求“新建一个游戏关卡页面”、“修复关卡重叠问题”或“解决 `window is not defined`”时调用。此技能会自动生成或修正一个标准的 React 容器组件，用于安全地挂载 Phaser 3 实例。

## 核心规范 (生成代码时必须遵守)

1. **避开 SSR (Hydration Mismatch)**
   - 必须通过动态 `import()` 加载 Phaser 引擎 (`createGame`)，并在 `useEffect` 内执行。
   - 容器 div (`ref={gameRef}`) 必须是一个纯净的空 div，不能有初始内容。

2. **生命周期与防重叠**
   - 在 `useEffect` 的清理函数 (cleanup) 中，**必须**调用 `gameInstanceRef.current.destroy(true)` 销毁实例，否则热更新 (HMR) 会导致多个 Canvas 堆叠。

3. **数据隔离与双向通信**
   - 从 `localStorage` 读取 `active_kid_id` 时，必须使用 `useRef` (如 `activeKidIdRef.current`)，以防止 Phaser 事件监听器中的闭包取到旧的 ID。
   - 必须监听引擎派发的自定义事件：`window.addEventListener('PHASER_LEVEL_COMPLETE', handleComplete)` 和 `PHASER_EXIT`。

4. **庆祝动画与奖励闭环**
   - 结算必须调用 `gradeTask` 与 `calculateMastery`。
   - 分数 `>= 100` 时，必须触发 `MISSION CLEAR` 动画 (`isCelebrating` state)，并设置 `setTimeout` (3.5秒后) 自动跳转回大地图 (`router.push('/play')`)。

## 代码模板示例
```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PhaserLevelPage({ params }: { params: Promise<{ levelId: string }> }) {
  const gameRef = useRef<HTMLDivElement>(null)
  const gameInstanceRef = useRef<any>(null)
  const activeKidIdRef = useRef<string | null>(null)
  const [isCelebrating, setIsCelebrating] = useState(false)
  const router = useRouter()

  useEffect(() => {
    activeKidIdRef.current = localStorage.getItem('active_kid_id')
    
    const initPhaser = async () => {
      if (!gameRef.current || gameInstanceRef.current) return
      const phaserModule = await import('@/game/phaser/createGame')
      gameInstanceRef.current = phaserModule.createGame(gameRef.current, { /* data */ })
    }
    initPhaser()

    const handleComplete = (e: any) => {
      // 必须处理分数计算与 localStorage 存储
      // ...
      if (newScore >= 100) setIsCelebrating(true)
    }

    window.addEventListener('PHASER_LEVEL_COMPLETE', handleComplete)
    return () => {
      window.removeEventListener('PHASER_LEVEL_COMPLETE', handleComplete)
      if (gameInstanceRef.current) {
        gameInstanceRef.current.destroy(true)
        gameInstanceRef.current = null
      }
    }
  }, [])

  // 庆祝动画处理...
  return <div ref={gameRef}></div>
}
```