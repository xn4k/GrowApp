<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    as?: string
    delay?: number
    distance?: number
  }>(),
  {
    as: 'div',
    delay: 0,
    distance: 28,
  },
)

const element = ref<HTMLElement | null>(null)
const visible = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion || !('IntersectionObserver' in window)) {
    visible.value = true
    return
  }

  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      visible.value = true
      observer?.disconnect()
    },
    { threshold: 0.14, rootMargin: '0px 0px -40px' },
  )

  if (element.value) observer.observe(element.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <component
    :is="props.as"
    ref="element"
    class="reveal"
    :class="{ 'reveal--visible': visible }"
    :style="{
      '--reveal-delay': props.delay + 'ms',
      '--reveal-distance': props.distance + 'px',
    }"
  >
    <slot />
  </component>
</template>

<style scoped>
.reveal {
  opacity: 0;
  transform: translate3d(0, var(--reveal-distance), 0);
  transition:
    opacity 700ms cubic-bezier(0.2, 0.75, 0.25, 1) var(--reveal-delay),
    transform 700ms cubic-bezier(0.2, 0.75, 0.25, 1) var(--reveal-delay);
}

.reveal.reveal--visible {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (prefers-reduced-motion: reduce) {
  .reveal {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
