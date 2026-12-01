<script setup lang="ts">
// The worlds. The page keeps this mounted through all of them: within a world
// only the question changes (elevator transition); to the next world, its
// title and question column swing out like doors and the next ones in. The
// animation stays, and plays its way into the next world's loop.
const { worldIndex } = defineProps<{
  worldIndex: number
  questionIndex: number
}>()

const { t } = useI18n()
const { instance } = useInstance()
const store = useSurveyStore()

// Going back, every swap plays in reverse
const reverse = computed(() => store.direction === 'back')

const world = computed(() => instance.worlds[worldIndex]!)
const worldNumber = computed(() => String(worldIndex + 1).padStart(2, '0'))

/*
 * Hold the section's height through the world swap. Both doors take their
 * leaving element out of the flow before the next ones are inserted, and the
 * second one measures the section with both gone: the page collapsed to one
 * screen for that moment, and the browser clamped the scroll to the top.
 * The hold goes once the old world has left, not as soon as the next one is
 * in the flow: a shorter next world would shrink the page under the page's
 * smooth scroll to the top, and iOS Safari drops that scroll when the shrink
 * clamps its position (seen from world 3 to 4). By the time the old world is
 * gone, the scroll is done.
 */
const section = useTemplateRef<HTMLElement>('section')
watch(() => worldIndex, () => {
  const el = section.value
  if (el) el.style.minHeight = `${el.offsetHeight}px`
}, { flush: 'pre' })
const releaseHeight = () => section.value?.style.removeProperty('min-height')

/*
 * Desktop shortcut between worlds: the wheel over the animation (the centre
 * of the screen) steps to the next or previous world, among those reached.
 * One world per gesture, held through the doors. The buttons and dots still
 * reach every question, so it's only a shortcut (and none on touch screens).
 */
const stage = useTemplateRef<HTMLElement>('stage')
useWheelStep(stage, {
  onStep: direction => store.goToWorld(worldIndex + direction),
  holdMs: DOOR_SWAP * 1000
})
</script>

<template>
  <!-- data-door: the hinge each part swings on when the stage morph (into and
  out of the worlds) moves it, as its TransitionDoor does -->
  <section
    ref="section"
    class="
      relative flex flex-1 flex-col gap-8
      md:grid md:grid-cols-[minmax(0,25rem)_1fr_auto] md:items-center md:gap-10 md:pe-8
    "
  >
    <TransitionDoor
      hinge="right"
      :reverse="reverse"
    >
      <h1
        :key="worldIndex"
        data-door="right"
        tabindex="-1"
        class="
          text-[2.75rem] leading-none font-semibold uppercase outline-none
          md:order-3 md:w-min md:text-end md:text-6xl md:leading-[0.96] md:font-bold
        "
      >
        {{ t('worlds.title', { number: worldNumber }) }}
      </h1>
    </TransitionDoor>

    <!-- On desktop the wheel over the animation moves between worlds -->
    <div
      ref="stage"
      class="mx-auto w-full max-w-81 md:order-2 md:pointer-fine:cursor-ns-resize"
    >
      <StageVisual />
    </div>

    <!-- Within a world the dots stay (and light up); only the question rises out
    and the next one in. On desktop the column is centered, so its height must
    not change with the statement's length or the dots would jump: min-h fits
    the tallest question (4-line statement in Industria/es) and the spare room
    stays below the button -->
    <TransitionDoor
      hinge="left"
      :reverse="reverse"
      @after-leave="releaseHeight"
    >
      <div
        :key="worldIndex"
        data-door="left"
        class="relative flex flex-col gap-5 md:order-1 md:min-h-113"
      >
        <QuestionDots
          :total="world.questions.length"
          :current="questionIndex"
          :reached="store.lastReachedQuestion(worldIndex)"
          @select="store.goToQuestion(worldIndex, $event)"
        />

        <TransitionElevator :reverse="reverse">
          <QuestionField
            :key="questionIndex"
            :world-index="worldIndex"
            :question-index="questionIndex"
          />
        </TransitionElevator>
      </div>
    </TransitionDoor>
  </section>
</template>
