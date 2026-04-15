---
name: "level-generator-pro"
description: "Generates new game levels with dynamic config JSON and guaranteed solvability algorithms. Invoke when user wants a new level/subject or fixes unsolvable bugs."
---

# 关卡建造大师 (Level Generator Pro)

## 技能简介
当用户要求“开发第二章”、“加一个新的化学关卡”、“解决收集不到足够零件的死局”时调用。此技能会自动生成包含：**JSON 配置模板**、**Phaser Scene 类**，以及必须嵌入的**保底生成算法**。

## 核心规范 (生成代码时必须遵守)

1. **分离内容配置**
   - 所有的关卡剧本、时间限制、生成数量目标，必须定义在独立的 `JSON` 文件中（位于 `src/game/content/...`）。
   - 场景 (Scene) 只能从配置中读取参数，禁止将逻辑写死在类里。

2. **拒绝“纯随机”导致死局 (保底算法规范)**
   - 凡是“收集类”或“连线类”的关卡，在生成目标对象时，**禁止使用完全随机算法** (Math.random)。
   - **必须采用“保底生成 + 干扰项填充 + 洗牌 (Shuffle) 算法”**。
     - **示例**：如果配置要求收集 3 个红水晶，总计生成 10 个水晶。
     - 代码逻辑：必须先循环 `push` 3 个带有红色属性的实体，再 `push` 7 个带有蓝色/紫色属性的干扰项实体。最后对整个数组进行 `Phaser.Math.RND.shuffle(array)` 打乱。
     - 必须确保屏幕上一定有足够的正确道具，防止时间耗尽无解。

3. **WebGL 兼容性与场景清理**
   - 不得使用 `Graphics.rect()` 和 `clip()`。如果需要绘制，使用标准的 `fillRect` 或路径绘制 (`lineTo`, `fillPath`)。
   - 在 `create()` 或 `start()` 方法的首行，**必须显式调用** `this.scene.children.removeAll()` 清理旧有的 GameObject，防止 Next.js HMR 导致的图层重叠（如“出现了两个机械臂”的错误）。

4. **抛出标准化结算事件**
   - 关卡结算时，必须通过事件总线派发标准化数据：
   ```typescript
   window.dispatchEvent(new CustomEvent('PHASER_LEVEL_COMPLETE', {
     detail: {
       isCorrect: true, // boolean
       mistakes: [], // array of mistake codes
       timeTakenMs: 15000 // number
     }
   }))
   ```

## 代码模板示例 (保底算法)
```typescript
import * as Phaser from 'phaser'

export class ChemistryLevel extends Phaser.Scene {
  private config: any

  constructor() {
    super({ key: 'ChemistryLevel' })
  }

  init(data: any) {
    this.config = data.config
  }

  create() {
    // 强制清理重影
    this.scene.children.removeAll()
    
    // 生成目标 (保底机制)
    const requiredCount = this.config.targetCount // e.g. 3
    const totalCount = this.config.totalItems // e.g. 10
    const items = []
    
    // 1. 保底放入正确的物品
    for (let i = 0; i < requiredCount; i++) {
      items.push({ type: 'correct_molecule', color: 0xff0000 })
    }
    // 2. 放入干扰项
    for (let i = 0; i < totalCount - requiredCount; i++) {
      items.push({ type: 'wrong_molecule', color: 0x0000ff })
    }
    // 3. 打乱数组
    Phaser.Math.RND.shuffle(items)
    
    // 4. 渲染至屏幕
    items.forEach((item, index) => {
      // 渲染逻辑...
    })
  }
}
```