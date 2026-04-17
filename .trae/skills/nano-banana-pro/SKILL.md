---
name: "nano-banana-pro"
description: "A specialized skill for procedural 2D game asset creation. Invoke when generating high-fidelity, polished game props, characters, or particles using pure canvas/WebGL Graphics API without external image dependencies."
---

# Nano Banana Pro (Procedural Game Asset Crafter)

This skill forces the AI to elevate its procedural drawing capabilities (using Canvas or Phaser Graphics) to professional game studio standards.

## Core Philosophy
Instead of relying on simple primitives (triangles, basic circles, emojis), the AI must construct highly detailed, layered vector art that mimics hand-drawn or 3D-rendered assets.

## Guidelines for Drawing Assets
1. **Layering is Everything**: A good asset has a base shadow, a mid-tone body, an ambient occlusion layer, a highlight/specular layer, and often an emissive (glow) layer.
2. **Complex Paths**: Never use a simple `fillCircle` or `fillRect` for a main entity. Use `beginPath()`, `moveTo()`, `bezierCurveTo()`, and `lineTo()` to craft organic or intricate mechanical shapes.
3. **Lighting & Volume**: Fake 3D volume by drawing lighter polygons on the top/left and darker polygons on the bottom/right (assuming a top-left light source).
4. **Particles & Engine Exhaust**: Thrusters, magic auras, and engine exhaust should use multiple overlapping ellipses with `BlendModes.ADD` and varying opacity to create a hot core and soft outer glow.
5. **No Emojis**: Emojis are strictly forbidden for main game entities unless explicitly requested as a placeholder.

## Usage
When the user asks to "redesign a prop", "make the enemy look better", or "use nano-banana-pro", apply these principles to generate complex Phaser Graphics code.