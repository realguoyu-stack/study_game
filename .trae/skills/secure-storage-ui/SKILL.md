---
name: "secure-storage-ui"
description: "Generates secure PIN modals, data isolation logic, and hydrated React UI. Invoke when handling user data, permissions, or fixing 'prompt not supported'."
---

# 安全数据与授权管家 (Secure Storage UI)

## 技能简介
当用户要求“增加司令权限校验”、“解决 `window.prompt` 不支持的错误”、“增加新角色功能并隔离数据”时调用。此技能会自动生成包含：**安全授权的 React Modal**、**含前缀的本地存储方案**，以及**防水合报错的 useEffect 包装器**。

## 核心规范 (生成代码时必须遵守)

1. **废弃原生系统弹窗**
   - **绝对禁止**在 React 或 Next.js 中使用 `window.prompt` 或 `window.confirm`。
   - 所有敏感授权（如司令颁发 XP 奖励、家庭密码校验），**必须**通过定制的 React Modal 组件实现。
   - Modal 须具备高颜值（如 `backdrop-blur-sm`）、具备关闭按钮、密码输入框须隐藏字符（`••••`）或设为 `type="password"`，并在验证失败时给予明显提示。

2. **多角色数据隔离 (Storage Prefixing)**
   - 对于一切游戏进度（如分数、军衔、连杀），存取 `localStorage` 的键名**必须**加上 `active_kid_id` 前缀。
   - **标准格式**：`mastery_${kidId}_${levelId}`。
   - **奖励 XP 格式**：`mastery_${kidId}_bonus_xp`。
   - 在汇总计算（如军衔、能量核心）时，**必须**将基础关卡得分与 `bonus_xp`（额外奖励）全部加总。

3. **防 SSR 水合错误 (Hydration Mismatch)**
   - 在 Next.js 客户端组件 (`'use client'`) 中，禁止在组件顶层 (render phase) 直接调用 `localStorage.getItem` 或 `window.xxx`。
   - 所有的本地数据读取，**必须**放置在 `useEffect` 中，并将读取到的值同步到 `useState` 触发重绘。
   - 如果有不得不在渲染阶段判断逻辑的特殊情况，请使用 `typeof window !== 'undefined'` 作为短路拦截。

## 代码模板示例 (React Modal 安全校验)
```tsx
'use client'

import { useState, useEffect } from 'react'

export default function SecureActionComponent({ kidId }: { kidId: string }) {
  const [isPinPromptOpen, setIsPinPromptOpen] = useState(false)
  const [enteredPin, setEnteredPin] = useState('')
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    // 1. 防水合读取
    const loadData = () => {
      const saved = localStorage.getItem(`mastery_${kidId}_data`)
      setData(saved ? JSON.parse(saved) : null)
    }
    loadData()
  }, [kidId])

  const executeAction = () => {
    // 2. 数据隔离前缀写入
    localStorage.setItem(`mastery_${kidId}_bonus_xp`, '100')
    // 触发刷新
  }

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const commander = JSON.parse(localStorage.getItem('fleet_commander') || '{}')
    
    // 3. 授权校验
    if (enteredPin === commander.pin) {
      setIsPinPromptOpen(false)
      executeAction()
    } else {
      alert('❌ 授权码错误，拒绝访问。')
      setEnteredPin('')
    }
  }

  return (
    <div>
      <button onClick={() => setIsPinPromptOpen(true)}>执行特权操作</button>

      {/* 4. 废弃 prompt 的定制化 Modal */}
      {isPinPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-600 rounded-[2rem] p-8 max-w-sm w-full shadow-2xl relative">
            <h2 className="text-xl font-bold text-yellow-500 mb-2">司令部安全协议</h2>
            <form onSubmit={handlePinSubmit} className="space-y-6">
              <input 
                type="password" 
                maxLength={6}
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-slate-900/50 border border-slate-600 rounded-xl px-4 py-3 text-white tracking-[0.5em] text-center"
                placeholder="••••"
                required
                autoFocus
              />
              <button type="submit" disabled={enteredPin.length < 4}>确认授权</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
```