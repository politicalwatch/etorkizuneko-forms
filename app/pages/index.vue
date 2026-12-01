<script setup lang="ts">
import type { Step } from '#shared/survey/steps'

/*
 * The whole experience lives on this page: it renders the screen for the
 * current step of the survey store. Each screen is keyed by the step index so
 * it remounts per step (fresh local state, and a clean hook for transitions),
 * except the profiling and worlds screens: they stay across their fields /
 * questions and swap only what changes (TransitionElevator, TransitionDoor).
 */
const store = useSurveyStore()

// The step whose screen is on the page: the store's, except while a splash
// comes in over the step before it (see below), which stays until then
const outgoing = ref<Step | null>(null)
const shown = computed(() => outgoing.value ?? store.step)

const screenKey = computed(() => {
  const step = shown.value
  if (step.kind === 'profiling') return 'profiling'
  if (step.kind === 'question') return 'worlds'
  return store.stepIndex
})

await useResponsePersistence()

// The central animation plays the loop of the current splash or world, and
// moves between them as the steps do. Its frames start loading right away:
// the intro and profiling give them time.
const stage = useStage()
function stageLoopOf(step: Step) {
  if (step.kind === 'splash') return step.position === 'before' ? 0 : STAGE_LOOP_COUNT - 1
  if (step.kind === 'question') return step.worldIndex + 1
  return null
}
watchEffect(() => {
  const loop = stageLoopOf(store.step)
  if (loop != null) stage.setTarget(loop)
})
onMounted(stage.preload)

// Worlds and splash sit on white; everything else on black
const surfaceOf = (step: Step) =>
  step.kind === 'splash' || step.kind === 'question' ? 'surface-light' : 'surface-dark'

// Paint the page canvas (<html> and <body>) with the current surface too:
// mobile Safari tints its bars (and the overscroll area) from it, else they
// show white bands around the black screens. theme-color does the same for
// browsers that read it.
const isLight = computed(() => surfaceOf(shown.value) === 'surface-light')
const canvasClass = () => isLight.value ? 'bg-paper' : 'bg-ink'
useHead({
  htmlAttrs: { class: canvasClass },
  bodyAttrs: { class: canvasClass },
  meta: [{ name: 'theme-color', content: () => isLight.value ? '#ffffff' : '#000000' }]
})

// On mobile the white screens are full-bleed, without the tagline
const isCompactFooter = (step: Step) => surfaceOf(step) === 'surface-light'

// The screen's box; the incoming screen of a scroll transition uses it too
const screenClass = 'flex flex-1 flex-col px-6 py-10 pe-12 sm:px-24'

/*
 * Moves into and out of the splashes run on a cover: the next screen, laid
 * out with the same boxes as the page over the current one, which becomes the
 * real one when the move ends. Into a splash, the move plays whole (the
 * previous step's button moved on); out of one, it follows the person's
 * scroll (useScrollAdvance).
 *
 * Into the opening splash and out of the closing one, the cover rises from
 * the bottom (the result is a modal of its own, so only its black surface
 * rises, as in the design). Between the splashes and the worlds, the central
 * animation glides over (see below).
 */
const incoming = computed(() => {
  if (outgoing.value) return store.step
  return store.step.kind === 'splash' && store.nextStep ? store.nextStep : null
})
const main = useTemplateRef<HTMLElement>('main')
const cover = useTemplateRef<HTMLElement>('cover')
const coverScreen = useTemplateRef<HTMLElement>('coverScreen')

/*
 * Into and out of the worlds, the central animation carries over: the
 * splash's and the world's are one element that glides from one place to the
 * other while the content around it swaps (stageMorph). The cover is then
 * transparent, and only the content around the animation shows it. With
 * reduced motion, the cover fades in as a whole instead.
 */
const isMorph = (from: Step, to: Step) =>
  (from.kind === 'splash' && to.kind === 'question') || (from.kind === 'question' && to.kind === 'splash')
const morphing = computed(() =>
  !!incoming.value && isMorph(shown.value, incoming.value) && !prefersReducedMotion()
)
const buildMove = (el: HTMLElement) =>
  morphing.value ? stageMorph(main.value!, coverScreen.value!) : coverRise(el)

const { advance } = useScrollAdvance(() => outgoing.value ? null : cover.value, {
  build: buildMove,
  // The animation starts turning into the next loop as it glides there
  onCommit: () => {
    const loop = incoming.value && stageLoopOf(incoming.value)
    if (loop != null) stage.setTarget(loop)
  },
  onAdvance: () => store.next()
})

// Into a splash (from the last profiling field or the last question): the
// previous screen stays on the page, inert, until the splash is in place
watch(() => store.step, async (step, prev) => {
  if (step.kind !== 'splash') return
  outgoing.value = prev
  await nextTick()
  const page = main.value
  const done = () => {
    if (page) page.inert = false
    outgoing.value = null
  }
  if (!page || !cover.value || !coverScreen.value) return done()
  page.inert = true
  // Whoever scrolled down to answer gets the header back as the splash comes
  // in. The previous screen is still on the page, so its height holds
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
  buildMove(cover.value).eventCallback('onComplete', done).play()
})

// The page clips its overflow: content moving in from below mustn't add a
// scrollbar meanwhile

// A new world starts at the top: on mobile its screen is taller than the
// viewport, and whoever scrolled down to answer would miss the next world's
// title and animation coming in. The page glides up while the old world
// leaves (instantly with reduced motion). The first world counts too: it
// comes in from a splash
const isNewWorld = (step: Step, prev: Step) =>
  step.kind === 'question' && (prev.kind !== 'question' || step.worldIndex !== prev.worldIndex)

// Move focus into the new screen so keyboard and screen reader users land on
// it: its main field if it has one, else its heading. Skipped on first load.
// Content still on its way out is inert: skip it. On a new world, without
// scrolling to the field: that would undo the glide to the top.
const find = (selector: string) =>
  [...main.value?.querySelectorAll<HTMLElement>(selector) ?? []].find(el => !el.closest('[inert]'))
// A new screen starts at the top too: going back from the worlds (taller than
// the viewport on mobile) to the profiling, the page kept their scroll
watch(screenKey, () => window.scrollTo({ top: 0, behavior: 'instant' }))

watch(shown, async (step, prev) => {
  const newWorld = isNewWorld(step, prev)
  if (newWorld) {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
  }
  await nextTick()
  const target = find('[data-autofocus]') ?? find('h1')
  target?.focus({ preventScroll: newWorld })
})
</script>

<template>
  <div
    class="relative flex min-h-dvh flex-col overflow-clip"
    :class="surfaceOf(shown)"
  >
    <AppHeader class="relative z-20" />

    <main
      ref="main"
      :class="screenClass"
    >
      <ScreenStep
        :key="screenKey"
        :step="shown"
        @continue="advance"
      />
    </main>

    <AppFooter
      class="relative z-20"
      :compact="isCompactFooter(shown)"
    />

    <AppProgressRuler
      :progress="store.progress"
      :complete="store.finished"
      class="fixed end-3 top-1/2 z-20 -translate-y-1/2 sm:end-4"
    />

    <!-- Header and footer stay on top: invisible copies only hold their space -->
    <div
      v-if="incoming"
      :key="outgoing ? 'into-splash' : store.stepIndex"
      ref="cover"
      class="fixed inset-0 z-10 flex flex-col"
      :class="[surfaceOf(incoming), { 'bg-transparent!': morphing }]"
      inert
    >
      <AppHeader class="invisible" />
      <div
        ref="coverScreen"
        :class="screenClass"
      >
        <ScreenStep
          v-if="incoming.kind !== 'result'"
          :step="incoming"
        />
      </div>
      <AppFooter
        class="invisible"
        :compact="isCompactFooter(incoming)"
      />
    </div>
  </div>
</template>
