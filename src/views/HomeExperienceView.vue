<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import CountUp from '@/components/motion/CountUp.vue'
import RevealOnScroll from '@/components/motion/RevealOnScroll.vue'
import SpotlightCard from '@/components/motion/SpotlightCard.vue'
import { useAuthStore } from '@/stores/auth'

type ShowcasePlant = {
  name: string
  code: string
  phase: string
  day: number
  progress: number
  remaining: number
  tone: string
}

const auth = useAuthStore()
const selectedIndex = ref(0)
const circumference = 2 * Math.PI * 46

const plants: ShowcasePlant[] = [
  {
    name: 'Northern Garden #04',
    code: 'NG–04',
    phase: 'Blüte',
    day: 31,
    progress: 68,
    remaining: 25,
    tone: '#7dffad',
  },
  {
    name: 'Velvet Leaf #02',
    code: 'VL–02',
    phase: 'Vegetation',
    day: 18,
    progress: 24,
    remaining: 66,
    tone: '#7ce8ff',
  },
  {
    name: 'Purple Orbit #07',
    code: 'PO–07',
    phase: 'Erntefenster',
    day: 57,
    progress: 96,
    remaining: 3,
    tone: '#b994ff',
  },
]

const selectedPlant = computed(() => plants[selectedIndex.value] ?? plants[0]!)
const progressOffset = computed(() => circumference * (1 - selectedPlant.value.progress / 100))
</script>

<template>
  <div class="experience">
    <section class="hero">
      <div class="hero__inner">
        <RevealOnScroll class="hero__copy" :distance="18">
          <div class="system-kicker">
            <span class="live-dot"></span>
            Grow intelligence · online
            <i>v0.10</i>
          </div>
          <h1>Your grow.<span class="shiny-text">Fully dialed in.</span></h1>
          <p class="hero__lead">
            Phasen, Notizen und Erntefenster in einem lebendigen Control Center. Weniger
            Tabellengefühl. Mehr Klarheit über das, was gerade wirklich wächst.
          </p>
          <div class="hero__actions">
            <RouterLink :to="auth.user ? '/planner' : '/login'" class="primary-button hero-button">
              {{ auth.user ? 'Control Center öffnen' : 'Grow starten' }} <span>↗</span>
            </RouterLink>
            <a href="#system" class="secondary-button hero-button"
              >System entdecken <span>↓</span></a
            >
          </div>
          <dl class="hero__metrics">
            <div>
              <dt><CountUp :value="100" suffix="%" /></dt>
              <dd>deine Daten</dd>
            </div>
            <div>
              <dt><CountUp :value="4" /></dt>
              <dd>Zyklusstatus</dd>
            </div>
            <div>
              <dt><CountUp :value="0" /></dt>
              <dd>E-Mails im Chat</dd>
            </div>
          </dl>
        </RevealOnScroll>

        <RevealOnScroll class="console-wrap" :delay="120">
          <SpotlightCard class="command-card">
            <header class="command-bar">
              <span class="window-dots"><i></i><i></i><i></i></span>
              <small>PLANTLOG / LIVE CYCLE</small>
              <b><i></i> SYNCED</b>
            </header>
            <div class="plant-tabs" role="tablist" aria-label="Beispielpflanzen">
              <button
                v-for="(plant, index) in plants"
                :key="plant.code"
                type="button"
                role="tab"
                :aria-selected="selectedIndex === index"
                :class="{ active: selectedIndex === index }"
                @click="selectedIndex = index"
              >
                {{ plant.code }}
              </button>
            </div>
            <div class="cycle-main">
              <div class="cycle-ring" :style="{ '--tone': selectedPlant.tone }">
                <svg viewBox="0 0 108 108" aria-hidden="true">
                  <circle class="track" cx="54" cy="54" r="46" />
                  <circle
                    class="value"
                    cx="54"
                    cy="54"
                    r="46"
                    :stroke-dasharray="circumference"
                    :stroke-dashoffset="progressOffset"
                  />
                </svg>
                <strong>{{ selectedPlant.progress }}<small>%</small><span>cycle</span></strong>
              </div>
              <div>
                <p class="mono-label">Aktiver Zyklus</p>
                <h2>{{ selectedPlant.name }}</h2>
                <p class="phase-line">
                  <b :style="{ color: selectedPlant.tone }">{{ selectedPlant.phase }}</b>
                  <span>Tag {{ selectedPlant.day }}</span>
                  <span>noch {{ selectedPlant.remaining }} T.</span>
                </p>
              </div>
            </div>
            <div class="telemetry">
              <div><span>VPD</span><strong>1.21</strong><small>kPa</small></div>
              <div><span>pH</span><strong>6.3</strong><small>root</small></div>
              <div><span>EC</span><strong>1.7</strong><small>mS/cm</small></div>
            </div>
            <div class="timeline">
              <div>
                <i :style="{ width: selectedPlant.progress + '%' }"></i
                ><b :style="{ left: selectedPlant.progress + '%' }"></b>
              </div>
              <p><span>Seed</span><span>Vegetation</span><span>Bloom</span><span>Harvest</span></p>
            </div>
          </SpotlightCard>
          <div class="float-chip float-chip--left">
            <b>↗</b><span><strong>+7 Tage</strong><small>seit letzter Phase</small></span>
          </div>
          <div class="float-chip float-chip--right">
            <i></i><span><strong>Optimal</strong><small>alles im grünen Bereich</small></span>
          </div>
        </RevealOnScroll>
      </div>
      <div class="marquee" aria-hidden="true">
        <p>
          LIVE CYCLES <i>✦</i> VEGETATION <i>✦</i> BLOOM WINDOW <i>✦</i> PRIVATE NOTES
          <i>✦</i> COMMUNITY SIGNAL <i>✦</i> LIVE CYCLES <i>✦</i> VEGETATION <i>✦</i> BLOOM WINDOW
          <i>✦</i> PRIVATE NOTES <i>✦</i> COMMUNITY SIGNAL <i>✦</i>
        </p>
      </div>
    </section>

    <section id="system" class="feature-shell">
      <RevealOnScroll class="feature-heading">
        <div>
          <p class="eyebrow">One system. Every phase.</p>
          <h2>Gebaut für den ganzen Zyklus.</h2>
        </div>
        <p>
          Keine generische To-do-App mit grüner Farbe. Jede Interaktion folgt dem Rhythmus eines
          echten Grows.
        </p>
      </RevealOnScroll>

      <div class="bento-grid">
        <RevealOnScroll class="wide" :delay="40">
          <SpotlightCard class="feature-card timeline-card">
            <div class="feature-copy">
              <span class="feature-number">01</span>
              <p class="mono-label">Cycle engine</p>
              <h3>Dein Grow wird zur Timeline.</h3>
              <p>
                Vegetation, Blüte und Erntefenster werden sofort als verständlicher Fortschritt
                sichtbar.
              </p>
            </div>
            <div class="mini-cycle" aria-hidden="true">
              <div><small>VEG</small><strong>28</strong><span>Tage</span></div>
              <i>→</i>
              <div class="active"><small>BLOOM</small><strong>56</strong><span>Tage</span></div>
              <i>→</i>
              <div><small>WINDOW</small><strong>24.10</strong><span>estimate</span></div>
            </div>
          </SpotlightCard>
        </RevealOnScroll>

        <RevealOnScroll :delay="80">
          <SpotlightCard class="feature-card" glow="185, 148, 255">
            <span class="feature-number violet">02</span>
            <p class="mono-label">Signal over noise</p>
            <h3>Notizen mit Kontext.</h3>
            <p>Beobachtungen bleiben am Grow – privat und dort, wo sie Sinn ergeben.</p>
            <div class="note-stack" aria-hidden="true">
              <span>Stretch nimmt ab</span><span>Trichome prüfen</span><span>EC angepasst</span>
            </div>
          </SpotlightCard>
        </RevealOnScroll>

        <RevealOnScroll :delay="60">
          <SpotlightCard class="feature-card" glow="95, 215, 255">
            <span class="feature-number blue">03</span>
            <p class="mono-label">Members only</p>
            <h3>Community ohne Datenleck.</h3>
            <p>Anzeigenamen statt E-Mail-Adressen. Eigene Moderation inklusive.</p>
            <div class="avatars" aria-hidden="true"><i>GF</i><i>NL</i><i>PO</i><i>+8</i></div>
          </SpotlightCard>
        </RevealOnScroll>

        <RevealOnScroll class="wide" :delay="100">
          <SpotlightCard class="feature-card control-card">
            <div>
              <span class="feature-number">04</span>
              <p class="mono-label">Control room</p>
              <h3>Ein Dashboard, das mitdenkt.</h3>
              <p>
                Status, Restzeit und Fortschritt reagieren auf echte Daten – nicht auf Demo-Deko.
              </p>
            </div>
            <div class="control-bars" aria-hidden="true">
              <span style="--bar: 82%"><b>Climate</b><small>82%</small><i></i></span>
              <span style="--bar: 64%"><b>Cycle</b><small>64%</small><i></i></span>
              <span style="--bar: 91%"><b>Health</b><small>91%</small><i></i></span>
            </div>
          </SpotlightCard>
        </RevealOnScroll>
      </div>
    </section>

    <section class="cta-shell">
      <RevealOnScroll>
        <SpotlightCard class="cta-card" :tilt="false">
          <p class="eyebrow">Ready when you are</p>
          <h2>Bring deinen nächsten Zyklus <span>unter Kontrolle.</span></h2>
          <RouterLink :to="auth.user ? '/planner' : '/login'" class="primary-button hero-button">
            {{ auth.user ? 'Zum Growboard' : 'Account erstellen' }} <span>↗</span>
          </RouterLink>
        </SpotlightCard>
      </RevealOnScroll>
    </section>
  </div>
</template>

<style scoped>
.experience {
  overflow: clip;
}
.hero {
  position: relative;
  isolation: isolate;
}
.hero__inner {
  display: grid;
  min-height: calc(100vh - 4.25rem);
  max-width: 80rem;
  margin: auto;
  padding: clamp(4.5rem, 9vw, 8rem) 1rem 6rem;
  align-items: center;
  gap: clamp(3rem, 7vw, 7rem);
}
.hero__copy {
  max-width: 42rem;
}
.system-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: #b1c5b7;
  font-size: 0.68rem;
  font-weight: 750;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.system-kicker > i {
  padding: 0.25rem 0.48rem;
  border: 1px solid #7dffad33;
  border-radius: 99px;
  color: #7dffad;
  font-style: normal;
  background: #7dffad0f;
}
.live-dot,
.command-bar b i,
.float-chip--right > i {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  background: #7dffad;
  box-shadow: 0 0 0.9rem #7dffadd9;
  animation: pulse 1.8s ease-in-out 3;
}
.hero h1 {
  max-width: 11ch;
  margin-top: 1.35rem;
  font-size: clamp(3.75rem, 8vw, 7.4rem);
  font-weight: 690;
  line-height: 0.89;
  letter-spacing: -0.072em;
}
.shiny-text {
  display: block;
  padding-bottom: 0.12em;
  color: transparent;
  background: linear-gradient(105deg, #73fca6 16%, #e4ffec 38%, #73fca6 56%, #a887ff 82%);
  background-size: 220% auto;
  background-clip: text;
  background-position: 50% center;
}
.hero__lead {
  max-width: 37rem;
  margin-top: 1.8rem;
  color: #9eb2a5;
  font-size: clamp(1rem, 1.5vw, 1.16rem);
  line-height: 1.8;
}
.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 2rem;
}
.hero-button {
  min-height: 3.15rem;
  gap: 0.8rem;
  padding-inline: 1.2rem;
}
.hero__metrics {
  display: flex;
  gap: clamp(1.6rem, 4vw, 3rem);
  margin-top: 3rem;
}
.hero__metrics div {
  position: relative;
}
.hero__metrics div + div:before {
  position: absolute;
  top: 0.2rem;
  bottom: 0.2rem;
  left: calc(clamp(1.6rem, 4vw, 3rem) / -2);
  width: 1px;
  background: #ffffff1a;
  content: '';
}
.hero__metrics dt {
  min-width: 4ch;
  font-size: 1.35rem;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}
.hero__metrics dd {
  color: #6f8778;
  font-size: 0.72rem;
}
.console-wrap {
  position: relative;
  width: min(100%, 34rem);
  margin: auto;
}
.command-card {
  padding: 0;
  border: 1px solid #a6ffc529;
  border-radius: 1.75rem;
  background: linear-gradient(145deg, #101e17f0, #060f0af7);
  box-shadow:
    0 3rem 8rem #00000075,
    0 0 5rem #46e07d14;
}
.command-bar {
  display: flex;
  min-height: 3.5rem;
  padding: 0 1.2rem;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #ffffff12;
  color: #718779;
  font-family: monospace;
  font-size: 0.58rem;
  letter-spacing: 0.12em;
}
.window-dots {
  display: flex;
  gap: 0.32rem;
}
.window-dots i {
  width: 0.38rem;
  height: 0.38rem;
  border-radius: 50%;
  background: #486052;
}
.window-dots i:first-child {
  background: #7dffad;
}
.command-bar b {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: #7dffad;
  font-size: 0.55rem;
}
.command-bar b i {
  width: 0.32rem;
  height: 0.32rem;
}
.plant-tabs {
  display: flex;
  gap: 0.4rem;
  padding: 1rem 1.2rem 0;
}
.plant-tabs button {
  padding: 0.42rem 0.68rem;
  border: 1px solid transparent;
  border-radius: 0.6rem;
  color: #6d8475;
  background: transparent;
  font-family: monospace;
  font-size: 0.62rem;
  font-weight: 700;
  transition: 0.2s;
}
.plant-tabs button:hover {
  color: #c9ddd0;
  background: #ffffff0a;
}
.plant-tabs .active {
  border-color: #7dffad2e;
  color: #7dffad;
  background: #7dffad14;
}
.cycle-main {
  display: grid;
  grid-template-columns: 8rem 1fr;
  gap: 1.3rem;
  padding: 1.25rem;
  align-items: center;
}
.cycle-ring {
  position: relative;
  display: grid;
  width: 8rem;
  aspect-ratio: 1;
  place-items: center;
}
.cycle-ring svg {
  position: absolute;
  inset: 0;
  width: 100%;
  transform: rotate(-90deg);
}
.cycle-ring circle {
  fill: none;
  stroke-width: 5;
}
.cycle-ring .track {
  stroke: #ffffff0f;
}
.cycle-ring .value {
  stroke: var(--tone);
  stroke-linecap: round;
  filter: drop-shadow(0 0 7px var(--tone));
  transition:
    stroke 0.4s,
    stroke-dashoffset 0.7s;
}
.cycle-ring > strong {
  display: flex;
  align-items: center;
  flex-direction: column;
  font-size: 1.8rem;
  letter-spacing: -0.06em;
}
.cycle-ring > strong small {
  font-size: 0.65rem;
  color: #6f8778;
}
.cycle-ring > strong span {
  color: #607568;
  font-size: 0.55rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.mono-label {
  color: #6f8778;
  font-family: monospace;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.cycle-main h2 {
  margin-top: 0.45rem;
  font-size: clamp(1.15rem, 3vw, 1.45rem);
  font-weight: 650;
  letter-spacing: -0.035em;
}
.phase-line {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 0.7rem;
  color: #819789;
  font-size: 0.66rem;
}
.phase-line b {
  font-weight: 700;
}
.phase-line span:before {
  margin-right: 0.7rem;
  color: #3f5346;
  content: '•';
}
.telemetry {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0 1.2rem;
  border: 1px solid #ffffff11;
  border-radius: 0.9rem;
  background: #ffffff06;
}
.telemetry div {
  display: grid;
  padding: 0.9rem;
  grid-template-columns: 1fr auto;
  gap: 0.15rem 0.3rem;
}
.telemetry div + div {
  border-left: 1px solid #ffffff11;
}
.telemetry span {
  grid-column: 1/-1;
  color: #617668;
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.telemetry strong {
  font-size: 1.1rem;
}
.telemetry small {
  align-self: end;
  color: #5f7366;
  font-size: 0.52rem;
}
.timeline {
  padding: 1.6rem 1.2rem 1.35rem;
}
.timeline > div {
  position: relative;
  height: 2px;
  border-radius: 99px;
  background: #ffffff14;
}
.timeline > div i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #45db7a, #8affb3);
  transition: width 0.7s;
}
.timeline > div b {
  position: absolute;
  top: 50%;
  width: 0.55rem;
  height: 0.55rem;
  border: 2px solid #06120b;
  border-radius: 50%;
  background: #9affbb;
  box-shadow: 0 0 1rem #7dffade6;
  transform: translate(-50%, -50%);
  transition: left 0.7s;
}
.timeline p {
  display: flex;
  margin-top: 0.65rem;
  justify-content: space-between;
  color: #53675a;
  font-family: monospace;
  font-size: 0.49rem;
  text-transform: uppercase;
}
.float-chip {
  position: absolute;
  display: flex;
  padding: 0.7rem 0.85rem;
  align-items: center;
  gap: 0.65rem;
  border: 1px solid #ffffff1c;
  border-radius: 0.85rem;
  background: #0a1710f7;
  box-shadow: 0 1.3rem 3rem #00000057;
}
.float-chip--left {
  bottom: 3.5rem;
  left: -3.8rem;
}
.float-chip--right {
  top: 5rem;
  right: -3.6rem;
}
.float-chip--left > b {
  display: grid;
  width: 1.9rem;
  height: 1.9rem;
  place-items: center;
  border-radius: 0.55rem;
  color: #07120b;
  background: #7dffad;
}
.float-chip > span {
  display: flex;
  flex-direction: column;
}
.float-chip strong {
  font-size: 0.72rem;
}
.float-chip small {
  color: #718779;
  font-size: 0.56rem;
}
.marquee {
  overflow: hidden;
  padding: 0.85rem 0;
  border-block: 1px solid #7dffad1f;
  color: #789483;
  background: #7dffad06;
  font-family: monospace;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  white-space: nowrap;
}
.marquee p {
  width: max-content;
  transform: translateX(-1rem);
}
.marquee i {
  margin: 0 1rem;
  color: #7dffad;
  font-style: normal;
}
.feature-shell,
.cta-shell {
  max-width: 80rem;
  margin: auto;
  padding: 7rem 1rem 2rem;
  content-visibility: auto;
  contain-intrinsic-size: auto 900px;
}
.feature-heading {
  display: grid;
  gap: 2rem;
  align-items: end;
}
.feature-heading h2,
.cta-card h2 {
  max-width: 13ch;
  margin-top: 0.65rem;
  font-size: clamp(2.6rem, 6vw, 5.2rem);
  font-weight: 650;
  line-height: 0.98;
  letter-spacing: -0.06em;
}
.feature-heading > p {
  max-width: 31rem;
  color: #8da294;
  line-height: 1.75;
}
.bento-grid {
  display: grid;
  gap: 1rem;
  margin-top: 3.5rem;
}
.feature-card {
  min-height: 100%;
  padding: clamp(1.4rem, 3vw, 2rem);
  border: 1px solid #a6ffc521;
  border-radius: 1.5rem;
  background: linear-gradient(145deg, #101e17e0, #08120cf0);
  box-shadow: 0 1.6rem 4rem #0003;
}
.feature-number {
  display: grid;
  width: 2.3rem;
  height: 2.3rem;
  place-items: center;
  border: 1px solid #7dffad33;
  border-radius: 0.7rem;
  color: #7dffad;
  background: #7dffad12;
  font-family: monospace;
  font-size: 0.62rem;
  font-weight: 800;
}
.feature-number.violet {
  border-color: #b994ff38;
  color: #c5a5ff;
  background: #b994ff14;
}
.feature-number.blue {
  border-color: #5fd7ff38;
  color: #80dfff;
  background: #5fd7ff14;
}
.feature-card .mono-label {
  margin-top: 1.5rem;
}
.feature-card h3 {
  max-width: 22ch;
  margin-top: 0.5rem;
  font-size: clamp(1.45rem, 3vw, 2rem);
  font-weight: 630;
  line-height: 1.12;
  letter-spacing: -0.04em;
}
.feature-card p:not(.mono-label) {
  max-width: 34rem;
  margin-top: 0.8rem;
  color: #879c8e;
  line-height: 1.7;
}
.mini-cycle {
  display: grid;
  margin-top: 2rem;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 0.7rem;
  align-items: center;
}
.mini-cycle div {
  display: flex;
  min-height: 6.6rem;
  padding: 0.9rem;
  flex-direction: column;
  justify-content: center;
  border: 1px solid #ffffff12;
  border-radius: 1rem;
  background: #ffffff06;
}
.mini-cycle .active {
  border-color: #7dffad38;
  background: #7dffad0f;
}
.mini-cycle small,
.mini-cycle span {
  color: #617668;
  font-family: monospace;
  font-size: 0.5rem;
}
.mini-cycle strong {
  margin: 0.28rem 0;
  font-size: 1.3rem;
}
.mini-cycle > i {
  color: #52675a;
  font-style: normal;
}
.note-stack {
  display: flex;
  margin-top: 2rem;
  flex-direction: column;
  gap: 0.55rem;
}
.note-stack span {
  padding: 0.65rem 0.8rem;
  border: 1px solid #b994ff1f;
  border-radius: 0.7rem;
  color: #a899bc;
  background: #b994ff0a;
  font-size: 0.7rem;
}
.note-stack span:nth-child(2) {
  margin-left: 0.6rem;
}
.note-stack span:nth-child(3) {
  margin-left: 1.2rem;
}
.avatars {
  display: flex;
  margin-top: 2.2rem;
  padding-left: 0.45rem;
}
.avatars i {
  display: grid;
  width: 2.65rem;
  height: 2.65rem;
  margin-left: -0.45rem;
  place-items: center;
  border: 3px solid #0b1911;
  border-radius: 50%;
  color: #c1d8c9;
  background: #1a3024;
  font-size: 0.65rem;
  font-style: normal;
  font-weight: 700;
}
.avatars i:nth-child(2) {
  background: #24243a;
}
.avatars i:nth-child(3) {
  background: #14303a;
}
.avatars i:last-child {
  color: #8ae8ff;
  background: #10262d;
}
.control-card {
  display: grid;
  gap: 2rem;
}
.control-bars {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  justify-content: center;
}
.control-bars span {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.35rem 1rem;
  color: #8da294;
  font-size: 0.65rem;
}
.control-bars i {
  position: relative;
  grid-column: 1/-1;
  height: 0.35rem;
  overflow: hidden;
  border-radius: 99px;
  background: #ffffff0f;
}
.control-bars i:after {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--bar);
  border-radius: inherit;
  background: linear-gradient(90deg, #3ed87a, #8affb3);
  content: '';
}
.control-bars small {
  color: #6f8778;
}
.cta-shell {
  padding-bottom: 7rem;
}
.cta-card {
  position: relative;
  padding: clamp(2rem, 6vw, 5rem);
  border: 1px solid #7dffad29;
  border-radius: 2rem;
  text-align: center;
  background: #09150eeb;
}
.cta-card h2 {
  max-width: 15ch;
  margin-inline: auto;
}
.cta-card h2 span {
  color: #7dffad;
}
.cta-card .primary-button {
  margin-top: 2rem;
}
@keyframes pulse {
  50% {
    opacity: 0.48;
    transform: scale(0.72);
  }
}
@keyframes shine {
  to {
    background-position: -220% center;
  }
}
@keyframes float {
  50% {
    transform: translateY(-0.55rem);
  }
}
@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}
@media (min-width: 768px) {
  .feature-heading {
    grid-template-columns: 1.1fr 0.9fr;
  }
  .bento-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .wide {
    grid-column: span 2;
  }
  .timeline-card,
  .control-card {
    grid-template-columns: 0.9fr 1.1fr;
    align-items: end;
  }
}
@media (min-width: 1024px) {
  .hero__inner {
    grid-template-columns: minmax(0, 1.05fr) minmax(28rem, 0.95fr);
    padding-inline: 2rem;
  }
  .feature-shell,
  .cta-shell {
    padding-inline: 2rem;
  }
  .bento-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .wide {
    grid-column: span 2;
  }
}
@media (max-width: 1180px) {
  .float-chip {
    display: none;
  }
}
@media (max-width: 640px) {
  .hero__inner {
    min-height: auto;
    padding-top: 4.25rem;
  }
  .hero h1 {
    font-size: clamp(3.4rem, 18vw, 5rem);
  }
  .hero__metrics {
    justify-content: space-between;
    gap: 1.3rem;
  }
  .hero__metrics div + div:before {
    left: -0.65rem;
  }
  .cycle-main {
    grid-template-columns: 6.5rem 1fr;
    gap: 0.8rem;
  }
  .cycle-ring {
    width: 6.5rem;
  }
  .telemetry div {
    padding: 0.72rem;
  }
  .command-bar > small {
    display: none;
  }
  .mini-cycle {
    grid-template-columns: 1fr;
  }
  .mini-cycle > i {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .live-dot,
  .command-bar b i,
  .float-chip,
  .shiny-text,
  .marquee p {
    animation: none;
  }
}
</style>
