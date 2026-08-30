<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    as?: string
    glow?: string
    tilt?: boolean
  }>(),
  {
    as: 'div',
    glow: '116, 239, 159',
    tilt: true,
  },
)

const card = ref<HTMLElement | null>(null)
let pointerFrame = 0
let pointerX = 0
let pointerY = 0

function handlePointerMove(event: PointerEvent) {
  if (!card.value || event.pointerType === 'touch') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  pointerX = event.clientX
  pointerY = event.clientY
  if (pointerFrame) return

  pointerFrame = requestAnimationFrame(() => {
    pointerFrame = 0
    const element = card.value
    if (!element) return
    const bounds = element.getBoundingClientRect()
    const x = pointerX - bounds.left
    const y = pointerY - bounds.top
    const xPercent = x / bounds.width
    const yPercent = y / bounds.height

    element.style.setProperty('--spot-x', x + 'px')
    element.style.setProperty('--spot-y', y + 'px')

    if (props.tilt) {
      element.style.setProperty('--tilt-x', ((0.5 - yPercent) * 4).toFixed(2) + 'deg')
      element.style.setProperty('--tilt-y', ((xPercent - 0.5) * 5).toFixed(2) + 'deg')
    }
  })
}

function resetTilt() {
  card.value?.style.setProperty('--tilt-x', '0deg')
  card.value?.style.setProperty('--tilt-y', '0deg')
}

onBeforeUnmount(() => cancelAnimationFrame(pointerFrame))
</script>

<template>
  <component
    :is="props.as"
    ref="card"
    class="spotlight-card"
    :style="{ '--spot-glow': props.glow }"
    @pointermove="handlePointerMove"
    @pointerleave="resetTilt"
  >
    <slot />
  </component>
</template>

<style scoped>
.spotlight-card {
  --spot-x: 50%;
  --spot-y: 50%;
  --tilt-x: 0deg;
  --tilt-y: 0deg;
  position: relative;
  overflow: hidden;
  isolation: isolate;
  transform: perspective(1100px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y));
  transform-style: preserve-3d;
  transition:
    transform 240ms ease,
    border-color 240ms ease;
  will-change: auto;
}

.spotlight-card::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: radial-gradient(
    420px circle at var(--spot-x) var(--spot-y),
    rgba(var(--spot-glow), 0.15),
    transparent 48%
  );
  content: '';
  opacity: 0;
  transition: opacity 260ms ease;
  pointer-events: none;
}

.spotlight-card:hover::before,
.spotlight-card:focus-within::before {
  opacity: 1;
}

@media (hover: hover) {
  .spotlight-card:hover {
    will-change: transform;
  }
}

@media (hover: none), (prefers-reduced-motion: reduce) {
  .spotlight-card {
    transform: none;
    transition: border-color 240ms ease;
    will-change: auto;
  }

  .spotlight-card::before {
    display: none;
  }
}
</style>
