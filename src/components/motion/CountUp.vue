<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number
    duration?: number
    decimals?: number
    prefix?: string
    suffix?: string
  }>(),
  {
    duration: 900,
    decimals: 0,
    prefix: '',
    suffix: '',
  },
)

const element = ref<HTMLElement | null>(null)
const displayed = ref(0)
let frame = 0
let observer: IntersectionObserver | null = null
let hasStarted = false

function animate() {
  if (!hasStarted) return
  cancelAnimationFrame(frame)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    displayed.value = props.value
    return
  }

  const from = displayed.value
  const to = props.value
  const startedAt = performance.now()

  function step(now: number) {
    const progress = Math.min((now - startedAt) / props.duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    displayed.value = from + (to - from) * eased

    if (progress < 1) frame = requestAnimationFrame(step)
  }

  frame = requestAnimationFrame(step)
}

function start() {
  if (hasStarted) return
  hasStarted = true
  animate()
  observer?.disconnect()
}

function formatted(value: number) {
  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  }).format(value)
}

watch(() => props.value, animate)

onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    start()
    return
  }

  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) start()
    },
    { threshold: 0.4 },
  )

  if (element.value) observer.observe(element.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <span ref="element">{{ prefix }}{{ formatted(displayed) }}{{ suffix }}</span>
</template>
