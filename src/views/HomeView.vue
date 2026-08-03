<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <div class="page-shell">
    <section class="grid items-center gap-10 py-8 lg:grid-cols-[1.08fr_.92fr] lg:py-16">
      <div>
        <p class="eyebrow">Dein Grow. Dein Rhythmus.</p>
        <h1 class="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
          Weniger Zettel.
          <span class="text-[#74ef9f]">Mehr Überblick.</span>
        </h1>
        <p class="mt-6 max-w-2xl text-lg leading-8 text-[#a8baae]">
          Plane Vegetation und Blüte, halte Beobachtungen fest und sieh auf einen Blick,
          wo jede Pflanze in ihrem Zyklus steht.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <RouterLink :to="auth.user ? '/planner' : '/login'" class="primary-button">
            {{ auth.user ? 'Growboard öffnen' : 'Kostenlos starten' }}
          </RouterLink>
          <a href="#funktionen" class="secondary-button">So funktioniert es</a>
        </div>
        <div class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#7f9486]">
          <span class="flex items-center gap-2"><i class="size-1.5 rounded-full bg-[#74ef9f]"></i>Private Grow-Daten</span>
          <span class="flex items-center gap-2"><i class="size-1.5 rounded-full bg-[#74ef9f]"></i>Flexible Zyklen</span>
          <span class="flex items-center gap-2"><i class="size-1.5 rounded-full bg-[#74ef9f]"></i>Community-Chat</span>
        </div>
      </div>

      <div class="relative mx-auto w-full max-w-xl">
        <div class="absolute -inset-10 -z-10 rounded-full bg-[#43d77b]/10 blur-3xl"></div>
        <div class="surface-card overflow-hidden !p-0">
          <div class="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-[#74ef9f]">Aktiver Zyklus</p>
              <p class="mt-1 font-semibold">Northern Garden #04</p>
            </div>
            <span class="rounded-full bg-[#74ef9f]/10 px-3 py-1 text-xs font-semibold text-[#74ef9f]">Blüte</span>
          </div>
          <div class="space-y-6 p-5 sm:p-6">
            <div>
              <div class="mb-2 flex justify-between text-sm">
                <span class="text-[#91a99a]">Gesamtfortschritt</span>
                <strong>68 %</strong>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-white/7">
                <div class="h-full w-[68%] rounded-full bg-gradient-to-r from-[#3dd879] to-[#9bf7b9]"></div>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div class="subtle-card !p-3">
                <p class="text-xs text-[#7f9486]">Blütetag</p>
                <p class="mt-1 text-xl font-semibold">31</p>
              </div>
              <div class="subtle-card !p-3">
                <p class="text-xs text-[#7f9486]">Restzeit</p>
                <p class="mt-1 text-xl font-semibold">25 T.</p>
              </div>
              <div class="subtle-card !p-3">
                <p class="text-xs text-[#7f9486]">Notizen</p>
                <p class="mt-1 text-xl font-semibold">14</p>
              </div>
            </div>
            <div class="subtle-card flex items-start gap-3">
              <span class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#74ef9f]/10 text-[#74ef9f]">✓</span>
              <div>
                <p class="text-sm font-medium">Alles im grünen Bereich</p>
                <p class="mt-1 text-xs leading-5 text-[#7f9486]">Nächster Check in zwei Tagen. Letzte Notiz heute um 18:40 Uhr.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="funktionen" class="grid gap-4 py-10 md:grid-cols-3 lg:py-16">
      <article class="surface-card">
        <span class="grid size-10 place-items-center rounded-xl bg-[#74ef9f]/10 text-xl text-[#74ef9f]">01</span>
        <h2 class="mt-5 text-xl font-semibold">Zyklen planen</h2>
        <p class="mt-2 leading-7 text-[#91a99a]">Vegetation, Blüte und Erntefenster werden transparent und anpassbar dargestellt.</p>
      </article>
      <article class="surface-card">
        <span class="grid size-10 place-items-center rounded-xl bg-[#74ef9f]/10 text-xl text-[#74ef9f]">02</span>
        <h2 class="mt-5 text-xl font-semibold">Beobachtungen behalten</h2>
        <p class="mt-2 leading-7 text-[#91a99a]">Notizen bleiben direkt am Grow und gehen nicht mehr zwischen Chats und Zetteln verloren.</p>
      </article>
      <article class="surface-card">
        <span class="grid size-10 place-items-center rounded-xl bg-[#74ef9f]/10 text-xl text-[#74ef9f]">03</span>
        <h2 class="mt-5 text-xl font-semibold">Sicher austauschen</h2>
        <p class="mt-2 leading-7 text-[#91a99a]">Der Mitglieder-Chat nutzt Anzeigenamen statt öffentlicher E-Mail-Adressen.</p>
      </article>
    </section>
  </div>
</template>
