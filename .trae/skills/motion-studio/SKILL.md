---
name: "motion-studio"
description: "Provides context for creating advanced animations using Motion (Framer Motion) including CSS spring generation. Invoke when user asks for fluid, high-quality animations and transitions."
---

# Motion Studio Skill

Allow your LLM to improve its animation skills by leveraging advanced Motion (formerly Framer Motion) concepts.

## Core Capabilities
- **Advanced Transitions**: Generate fluid, high-quality layout animations and shared element transitions.
- **CSS Spring Generation**: Create natural, physics-based spring animations for UI elements instead of linear or ease-in-out curves.
- **Visual Editing Context**: Understand that Motion Studio provides visual editing tools, and use that context to structure animation variants logically.

## Guidelines
- Always prefer physics-based springs (stiffness, damping, mass) over duration-based easing for UI interactions.
- Stagger children animations for list reveals.
- Use `layoutId` for seamless element transitions across component states.
- Ensure all animations feel purposeful and do not cause motion sickness (respect `prefers-reduced-motion`).