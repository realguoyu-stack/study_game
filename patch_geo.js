const fs = require('fs');
const p = 'apps/web/src/game/phaser/levels/templates/GeometryLevel.ts';
let code = fs.readFileSync(p, 'utf8');

// 1. Add ddaTier
code = code.replace("private matchedCount: number = 0", "private matchedCount: number = 0\n  private ddaTier: string = 'bronze'");

// 2. Replace applyDDA
code = code.replace(/private applyDDA\(\) \{[\s\S]*?\}\n\}/, `private applyDDA() {
    const masteryScore = this.config.currentScore || 0;
    let floatSpeedMultiplier = 1;
    let timeLimit = 180;

    if (masteryScore >= 75) {
      floatSpeedMultiplier = 1.5;
      timeLimit = 45;
      this.ddaTier = 'gold';
    } else if (masteryScore >= 50) {
      floatSpeedMultiplier = 1;
      timeLimit = 90;
      this.ddaTier = 'silver';
    } else {
      floatSpeedMultiplier = 0.2;
      timeLimit = 180;
      this.ddaTier = 'bronze';
    }

    this.scene.registry.set('ddaConfig', { floatSpeedMultiplier, timeLimit });

    let tierName = '青铜期 (基础图形)';
    let tierColor = '#cd7f32';
    if (this.ddaTier === 'gold') {
      tierName = '黄金期 (高危视觉干扰)';
      tierColor = '#fbbf24';
    } else if (this.ddaTier === 'silver') {
      tierName = '白银期 (图形恒常性)';
      tierColor = '#94a3b8';
    }

    const tierBg = this.scene.add.graphics().setDepth(199).setAlpha(0);
    tierBg.fillStyle(0x0f172a, 0.8);
    tierBg.fillRoundedRect(512 - 250, 384 - 40, 500, 80, 20);
    tierBg.lineStyle(2, parseInt(tierColor.replace('#', '0x')), 1);
    tierBg.strokeRoundedRect(512 - 250, 384 - 40, 500, 80, 20);

    const tierText = this.scene.add.text(512, 384, \`当前难度：\${tierName}\`, {
      fontSize: '36px', fontFamily: '"Microsoft YaHei", sans-serif', color: tierColor, fontStyle: 'bold',
      shadow: { blur: 10, color: '#000000', fill: true }
    }).setOrigin(0.5).setDepth(200).setAlpha(0);

    this.scene.tweens.add({
      targets: [tierBg, tierText], alpha: 1, y: '-=34', duration: 800, ease: 'Cubic.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: [tierBg, tierText], alpha: 0, y: '-=50', delay: 2000, duration: 800, ease: 'Cubic.easeIn',
          onComplete: () => { tierText.destroy(); tierBg.destroy(); }
        });
      }
    });
  }`);

// 3. Replace drawShape
code = code.replace(/private drawShape\([\s\S]*?return container\n    \}\n  \}/, `private drawShape(scene: Phaser.Scene, type: string, x: number, y: number, size: number, isGhost: boolean = false): Phaser.GameObjects.GameObject {
    const container = scene.add.container(x, y)
    
    let color = 0xffffff
    let glowColor = 0xffffff
    let darkColor = 0x000000

    if (type.startsWith('circle') || type === 'ellipse') {
      color = 0x60a5fa; glowColor = 0x3b82f6; darkColor = 0x1e3a8a
    } else if (type.startsWith('square') || type === 'rectangle') {
      color = 0x34d399; glowColor = 0x10b981; darkColor = 0x064e3b
    } else if (type.startsWith('triangle') || type === 'rhombus') {
      color = 0xf87171; glowColor = 0xef4444; darkColor = 0x7f1d1d
    }

    if (isGhost) {
      // 凹槽占位符 (刻在大门上的凹槽) - 永远是标准的
      const slotBg = scene.add.graphics()
      slotBg.fillStyle(0x0f172a, 0.8) // 深黑凹洞
      slotBg.lineStyle(3, 0x475569, 1) // 边缘金属线

      if (type === 'circle') {
        slotBg.fillCircle(0, 0, size * 0.5)
        slotBg.strokeCircle(0, 0, size * 0.5)
      } else if (type === 'square') {
        slotBg.fillRect(-size * 0.45, -size * 0.45, size * 0.9, size * 0.9)
        slotBg.strokeRect(-size * 0.45, -size * 0.45, size * 0.9, size * 0.9)
      } else if (type === 'triangle') {
        slotBg.beginPath()
        slotBg.moveTo(0, -size * 0.55)
        slotBg.lineTo(size * 0.55, size * 0.45)
        slotBg.lineTo(-size * 0.55, size * 0.45)
        slotBg.closePath()
        slotBg.fillPath()
        slotBg.strokePath()
      }
      
      // 添加内圈幽光暗示需要什么能量
      slotBg.lineStyle(2, glowColor, 0.3)
      if (type === 'circle') slotBg.strokeCircle(0, 0, size * 0.4)
      else if (type === 'square') slotBg.strokeRect(-size * 0.35, -size * 0.35, size * 0.7, size * 0.7)
      else if (type === 'triangle') {
        slotBg.beginPath()
        slotBg.moveTo(0, -size * 0.4)
        slotBg.lineTo(size * 0.4, size * 0.35)
        slotBg.lineTo(-size * 0.4, size * 0.35)
        slotBg.closePath()
        slotBg.strokePath()
      }

      container.add(slotBg)
      return container
    } else {
      // 实际可拖拽的科幻能量块
      const glow = scene.add.graphics()
      glow.fillStyle(glowColor, 0.4)
      glow.fillCircle(0, 0, size * 0.8)
      glow.setBlendMode(Phaser.BlendModes.ADD)
      
      scene.tweens.add({
        targets: glow, scale: 1.2, alpha: 0.1, duration: 1000, yoyo: true, repeat: -1
      })

      const block = scene.add.graphics()
      block.fillStyle(darkColor, 1) // 内部暗色核心
      block.lineStyle(4, color, 1) // 外圈发光色
      
      if (type === 'circle') {
        block.fillCircle(0, 0, size * 0.45)
        block.strokeCircle(0, 0, size * 0.45)
      } else if (type === 'ellipse') {
        // 明显的椭圆 (拉长)
        block.fillEllipse(0, 0, size * 0.65, size * 0.3)
        block.strokeEllipse(0, 0, size * 0.65, size * 0.3)
      } else if (type === 'square') {
        block.fillRoundedRect(-size * 0.4, -size * 0.4, size * 0.8, size * 0.8, 8)
        block.strokeRoundedRect(-size * 0.4, -size * 0.4, size * 0.8, size * 0.8, 8)
      } else if (type === 'rectangle') {
        // 明显的长方形 (拉长)
        block.fillRoundedRect(-size * 0.65, -size * 0.3, size * 1.3, size * 0.6, 8)
        block.strokeRoundedRect(-size * 0.65, -size * 0.3, size * 1.3, size * 0.6, 8)
      } else if (type === 'triangle') {
        block.beginPath(); block.moveTo(0, -size * 0.5); block.lineTo(size * 0.5, size * 0.4); block.lineTo(-size * 0.5, size * 0.4); block.closePath(); block.fillPath(); block.strokePath();
      } else if (type === 'triangle_right') {
        // 直角三角形
        block.beginPath(); block.moveTo(-size * 0.4, -size * 0.5); block.lineTo(size * 0.4, size * 0.4); block.lineTo(-size * 0.4, size * 0.4); block.closePath(); block.fillPath(); block.strokePath();
      } else if (type === 'triangle_obtuse') {
        // 钝角三角形
        block.beginPath(); block.moveTo(-size * 0.4, -size * 0.2); block.lineTo(size * 0.6, size * 0.4); block.lineTo(-size * 0.6, size * 0.4); block.closePath(); block.fillPath(); block.strokePath();
      } else if (type === 'rhombus') {
        // 菱形 (干扰三角形)
        block.beginPath(); block.moveTo(0, -size * 0.5); block.lineTo(size * 0.4, 0); block.lineTo(0, size * 0.5); block.lineTo(-size * 0.4, 0); block.closePath(); block.fillPath(); block.strokePath();
      }

      container.add([glow, block])
      container.setSize(size, size)
      return container
    }
  }`);

// 4. Replace createDraggableShapes
code = code.replace(/private createDraggableShapes\(\) \{[\s\S]*?\}\n    \}\)\n  \}/, `private createDraggableShapes() {
    const bottomAreaY = 680
    
    let spawnList: string[] = []
    if (this.ddaTier === 'bronze') {
      spawnList = [...this.requiredShapes] // circle, triangle, square
    } else if (this.ddaTier === 'silver') {
      // 引入变形三角形
      const triangleVariant = Math.random() > 0.5 ? 'triangle_right' : 'triangle_obtuse'
      spawnList = ['circle', 'square', triangleVariant]
      // 随机再加一个正常形状作为混淆
      spawnList.push(['circle', 'square'][Math.floor(Math.random()*2)])
    } else if (this.ddaTier === 'gold') {
      const triangleVariant = Math.random() > 0.5 ? 'triangle_right' : 'triangle_obtuse'
      spawnList = ['circle', 'square', triangleVariant]
      // 引入强力视觉干扰陷阱
      spawnList.push('ellipse', 'rectangle', 'rhombus')
    }

    Phaser.Utils.Array.Shuffle(spawnList)
    
    const spacing = spawnList.length > 3 ? 140 : 180
    const startX = 512 - (spawnList.length - 1) * spacing / 2

    spawnList.forEach((shape, index) => {
      const x = startX + index * spacing
      const y = bottomAreaY

      const container = this.drawShape(this.scene, shape, x, y, 80, false) as Phaser.GameObjects.Container
      container.setDepth(10)
      
      // 白银和黄金期，引入随机旋转，考察图形恒常性
      if (this.ddaTier !== 'bronze') {
        container.angle = Phaser.Math.Between(-45, 45)
      }

      container.setData('shapeType', shape)
      container.setData('originX', x)
      container.setData('originY', y)
      container.setData('originAngle', container.angle)

      container.setInteractive({ useHandCursor: true })
      this.scene.input.setDraggable(container)

      this.scene.tweens.add({
        targets: container, y: y - 10, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      })

      container.on('dragstart', (pointer: any) => {
        if (this.currentState !== LevelState.MATCHING) return
        this.stopSpeech()
        this.scene.children.bringToTop(container)
        this.scene.tweens.killTweensOf(container)
        container.setScale(1.2)
        this.synth.playGrab()
      })

      container.on('drag', (pointer: any, dragX: number, dragY: number) => {
        if (this.currentState !== LevelState.MATCHING) return
        container.x = dragX
        container.y = dragY
      })

      container.on('drop', (pointer: any, dropZone: Phaser.GameObjects.Zone) => {
        if (this.currentState !== LevelState.MATCHING) return

        const draggedShape = container.getData('shapeType')
        const targetShape = dropZone.getData('shapeType') // 永远是 circle/square/triangle

        // 判定基类
        const getBaseShape = (s: string) => {
          if (s.startsWith('triangle')) return 'triangle'
          return s // ellipse, rectangle, rhombus 不会被归为基类
        }

        const draggedBase = getBaseShape(draggedShape)

        const slot = this.slots.find(s => s.shape === targetShape && s.zone === dropZone)

        if (draggedBase === targetShape && slot && !slot.isFilled) {
          container.x = dropZone.x
          container.y = dropZone.y
          container.setScale(1)
          // 放入凹槽后，恢复正向角度
          this.scene.tweens.add({ targets: container, angle: 0, duration: 200 })
          this.scene.input.setDraggable(container, false)
          
          slot.isFilled = true
          this.matchedCount++
          this.synth.playSuccess()

          this.scene.tweens.add({ targets: container, scale: 0.9, duration: 200, yoyo: true })

          this.checkMatchComplete()
        } else {
          this.handleDragFail(container, draggedBase !== targetShape)
        }
      })

      container.on('dragend', (pointer: any, dropped: boolean) => {
        if (this.currentState !== LevelState.MATCHING) return
        if (!dropped) {
          this.handleDragFail(container, false)
        }
      })
    })
  }`);

// 5. Update handleDragFail
code = code.replace(/private handleDragFail\(gameObject: Phaser\.GameObjects\.Container\) \{[\s\S]*?\}\n    \}\)\n  \}/, `private handleDragFail(gameObject: Phaser.GameObjects.Container, isTrap: boolean) {
    this.synth.playError()
    if (isTrap) {
      this.mistakes.push('误判干扰图形')
      this.scene.cameras.main.shake(200, 0.01)
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance('警告！图形特征不匹配，能量排斥！')
        u.lang = 'zh-CN'; u.rate = 1.3
        window.speechSynthesis.speak(u)
      }
    } else {
      this.mistakes.push('形状放入错误位置')
    }
    gameObject.setScale(1)
    
    const originX = gameObject.getData('originX')
    const originY = gameObject.getData('originY')
    const originAngle = gameObject.getData('originAngle') || 0

    this.scene.tweens.add({
      targets: gameObject, x: originX, y: originY, angle: originAngle, duration: 300, ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: gameObject, y: originY - 10, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        })
      }
    })
  }`);

fs.writeFileSync(p, code);
console.log('Geometry patched successfully.');