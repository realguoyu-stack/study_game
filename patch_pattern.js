const fs = require('fs');
const p = 'apps/web/src/game/phaser/levels/templates/PatternLevel.ts';
let code = fs.readFileSync(p, 'utf8');

// 1. Add ddaTier property
code = code.replace("private missingIndices: number[] = []", "private missingIndices: number[] = []\n  private ddaTier: string = 'bronze'");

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

    let tierName = '青铜期 (基础 AB/AAB 规律)';
    let tierColor = '#cd7f32';
    if (this.ddaTier === 'gold') {
      tierName = '黄金期 (高阶复合规律 & 多重挖空)';
      tierColor = '#fbbf24';
    } else if (this.ddaTier === 'silver') {
      tierName = '白银期 (进阶 ABC/AABB 规律)';
      tierColor = '#94a3b8';
    }

    const tierBg = this.scene.add.graphics().setDepth(199).setAlpha(0);
    tierBg.fillStyle(0x0f172a, 0.8);
    tierBg.fillRoundedRect(512 - 300, 384 - 40, 600, 80, 20);
    tierBg.lineStyle(2, parseInt(tierColor.replace('#', '0x')), 1);
    tierBg.strokeRoundedRect(512 - 300, 384 - 40, 600, 80, 20);

    const tierText = this.scene.add.text(512, 384, \`当前难度：\${tierName}\`, {
      fontSize: '32px', fontFamily: '"Microsoft YaHei", sans-serif', color: tierColor, fontStyle: 'bold',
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

// 3. Replace generatePattern
code = code.replace(/private generatePattern\(\) \{[\s\S]*?\}\n  \}/, `private generatePattern() {
    const shuffled = [...this.availableShapes].sort(() => Math.random() - 0.5)
    let basePattern: string[] = []
    
    // 根据 DDA 等级决定可能出现的规律模式
    let availableModes: string[] = []
    if (this.ddaTier === 'bronze') {
      availableModes = ['AB', 'AAB', 'ABB']
    } else if (this.ddaTier === 'silver') {
      availableModes = ['ABC', 'AABB']
    } else { // gold
      availableModes = ['ABCD', 'ABBC', 'ABCC']
    }
    
    this.patternType = availableModes[Math.floor(Math.random() * availableModes.length)]

    if (this.patternType === 'AB') {
      basePattern = [shuffled[0], shuffled[1]]
      this.sequenceLength = 7
    } else if (this.patternType === 'AAB') {
      basePattern = [shuffled[0], shuffled[0], shuffled[1]]
      this.sequenceLength = 8
    } else if (this.patternType === 'ABB') {
      basePattern = [shuffled[0], shuffled[1], shuffled[1]]
      this.sequenceLength = 8
    } else if (this.patternType === 'ABC') {
      basePattern = [shuffled[0], shuffled[1], shuffled[2]]
      this.sequenceLength = 8
    } else if (this.patternType === 'AABB') {
      basePattern = [shuffled[0], shuffled[0], shuffled[1], shuffled[1]]
      this.sequenceLength = 8
    } else if (this.patternType === 'ABCD') {
      basePattern = [shuffled[0], shuffled[1], shuffled[2], shuffled[3]]
      this.sequenceLength = 9
    } else if (this.patternType === 'ABBC') {
      basePattern = [shuffled[0], shuffled[1], shuffled[1], shuffled[2]]
      this.sequenceLength = 9
    } else if (this.patternType === 'ABCC') {
      basePattern = [shuffled[0], shuffled[1], shuffled[2], shuffled[2]]
      this.sequenceLength = 9
    }

    this.patternElements = Array.from(new Set(basePattern))

    this.sequence = []
    for (let i = 0; i < this.sequenceLength; i++) {
      this.sequence.push(basePattern[i % basePattern.length])
    }

    // 决定缺失的数量和位置
    let missingCount = 2
    if (this.ddaTier === 'silver') missingCount = 3
    if (this.ddaTier === 'gold') missingCount = 4
    
    this.missingIndices = []
    if (this.ddaTier === 'bronze') {
      // 青铜期：挖空总是出现在最后面连续的位置
      for (let i = this.sequenceLength - missingCount; i < this.sequenceLength; i++) {
        this.missingIndices.push(i)
      }
    } else {
      // 白银和黄金期：在非开头的随机位置挖空 (保证前1-2个图形能看出规律基调)
      let candidates: number[] = []
      for (let i = 2; i < this.sequenceLength; i++) {
        candidates.push(i)
      }
      Phaser.Utils.Array.Shuffle(candidates)
      this.missingIndices = candidates.slice(0, missingCount).sort((a, b) => a - b)
    }
  }`);

// 4. Replace createDraggableOptions
code = code.replace(/private createDraggableOptions\(\) \{[\s\S]*?\}\n    \}\)\n  \}/, `private createDraggableOptions() {
    const bottomY = 684
    
    // 生成可选项：基础选项是当前规律中的所有元素
    let optionsToSpawn = [...this.patternElements]
    
    // 白银和黄金期，混入干扰项（规律中未出现的图形）
    if (this.ddaTier !== 'bronze') {
      const unusedShapes = this.availableShapes.filter(s => !this.patternElements.includes(s))
      if (unusedShapes.length > 0) {
        optionsToSpawn.push(unusedShapes[0]) // 白银期加1个干扰
      }
      if (this.ddaTier === 'gold' && unusedShapes.length > 1) {
        optionsToSpawn.push(unusedShapes[1]) // 黄金期加2个干扰
      }
    }
    
    Phaser.Utils.Array.Shuffle(optionsToSpawn)
    
    const spacing = 130
    const startX = 512 - ((optionsToSpawn.length - 1) * spacing) / 2

    optionsToSpawn.forEach((shape, index) => {
      const x = startX + index * spacing
      
      const container = this.drawShape(this.scene, shape, x, bottomY, 60, false) as Phaser.GameObjects.Container
      container.setDepth(10)

      container.setData('shapeType', shape)
      container.setData('originX', x)
      container.setData('originY', bottomY)

      container.setInteractive({ useHandCursor: true })
      this.scene.input.setDraggable(container)

      this.scene.tweens.add({
        targets: container,
        y: bottomY - 10,
        duration: Phaser.Math.Between(1000, 1500),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })

      container.on('dragstart', () => {
        if (this.currentState !== LevelState.DRAGGING) return
        this.stopSpeech()
        this.scene.children.bringToTop(container)
        this.scene.tweens.killTweensOf(container)
        container.setScale(1.2)
        this.synth.playGrab()
      })

      container.on('drag', (pointer: any, dragX: number, dragY: number) => {
        if (this.currentState !== LevelState.DRAGGING) return
        container.x = dragX
        container.y = dragY
      })

      container.on('drop', (pointer: any, dropZone: Phaser.GameObjects.Zone) => {
        if (this.currentState !== LevelState.DRAGGING) return

        const draggedShape = container.getData('shapeType')
        const slot = this.slots.find(s => s.zone === dropZone)

        if (slot && !slot.isFilled) {
          if (draggedShape === slot.expectedShape) {
            this.handleDragSuccess(container, dropZone, slot)
          } else {
            this.handleDragFail(container)
          }
        } else {
          this.handleDragFail(container)
        }
      })

      container.on('dragend', (pointer: any, dropped: boolean) => {
        if (this.currentState !== LevelState.DRAGGING) return
        if (!dropped) {
          this.handleDragFail(container)
        }
      })
    })
  }`);

fs.writeFileSync(p, code);
console.log('PatternLevel patched successfully.');