<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'hero' | 'subtle'
  }>(),
  {
    variant: 'hero',
  },
)
</script>

<template>
  <div class="aurora" :class="'aurora--' + variant" aria-hidden="true">
    <div class="aurora__grid"></div>
    <div class="aurora__orb aurora__orb--lime"></div>
    <div class="aurora__orb aurora__orb--mint"></div>
    <div class="aurora__noise"></div>
  </div>
</template>

<style scoped>
.aurora {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  isolation: isolate;
  contain: paint;
}

.aurora__grid {
  position: absolute;
  inset: -20%;
  background-image:
    linear-gradient(rgba(139, 255, 181, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(139, 255, 181, 0.055) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(circle at 52% 30%, black, transparent 69%);
  transform: perspective(700px) rotateX(58deg) translateY(16%);
  transform-origin: center bottom;
}

.aurora__orb {
  position: absolute;
  width: 34rem;
  height: 34rem;
  border-radius: 999px;
  filter: blur(42px);
  opacity: 0.16;
  animation: aurora-settle 1.4s cubic-bezier(0.2, 0.75, 0.25, 1) both;
}

.aurora__orb--lime {
  top: -22rem;
  left: -11rem;
  background: #6dff9f;
}

.aurora__orb--mint {
  top: 4rem;
  right: -19rem;
  width: 30rem;
  height: 30rem;
  background: #22e6b2;
  animation-delay: 90ms;
}

.aurora__noise {
  position: absolute;
  inset: 0;
  opacity: 0.035;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.8'/%3E%3C/svg%3E");
}

.aurora--subtle .aurora__orb {
  opacity: 0.1;
}

.aurora--subtle .aurora__grid {
  opacity: 0.55;
}

@keyframes aurora-settle {
  from {
    transform: translate3d(3%, -2%, 0) scale(0.96);
  }
  to {
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .aurora__orb {
    animation: none;
  }
}
</style>
