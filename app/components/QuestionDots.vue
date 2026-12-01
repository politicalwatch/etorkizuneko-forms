<script setup lang="ts">
/*
 * Position within the current world: dots up to the current question are
 * solid, the rest pale. Each dot is a button to its question, enabled for the
 * questions already reached (forward too, after going back); the current one
 * is marked, not a target.
 *
 * One tab stop for the group (roving tabindex): it lands on the current dot,
 * the left / right arrow keys (and Home / End) move between the enabled
 * ones, and Enter or Space goes there.
 *
 * Each button is 24px, the minimum target size (WCAG 2.5.8), around a 12px
 * dot: the dots sit 24px apart, a bit wider than the design's ~20px. A
 * negative margin keeps the row where the bare dots were.
 */
const props = defineProps<{
  total: number
  // 0-based index of the current question
  current: number
  // 0-based index of the furthest question reached: the ones up to it can be
  // gone to (-1: none)
  reached: number
}>()

const emit = defineEmits<{
  select: [index: number]
}>()

const { t } = useI18n()

// The dot that takes the group's tab stop: the current one, until the arrow
// keys move away from it
const active = ref(props.current)
watch(() => props.current, (current) => {
  active.value = current
})

const isEnabled = (index: number) => index <= Math.max(props.reached, props.current)

function onKeydown(event: KeyboardEvent) {
  const enabled = Array.from({ length: props.total }, (_, index) => index).filter(isEnabled)
  const at = enabled.indexOf(active.value)
  const target = {
    ArrowLeft: enabled[at - 1],
    ArrowRight: enabled[at + 1],
    Home: enabled[0],
    End: enabled.at(-1)
  }[event.key]
  if (target === undefined) return
  event.preventDefault()
  active.value = target
  const group = event.currentTarget as HTMLElement
  ;(group.children[target] as HTMLElement | undefined)?.focus()
}

function select(index: number) {
  if (index !== props.current) emit('select', index)
}
</script>

<template>
  <div
    role="group"
    :aria-label="t('worlds.questions')"
    class="-m-1.5 flex items-center"
    @keydown="onKeydown"
  >
    <button
      v-for="(_, index) in props.total"
      :key="index"
      type="button"
      class="group grid size-6 place-items-center rounded-full outline-brand-500 focus-visible:outline-2 enabled:cursor-pointer"
      :class="{ 'cursor-default!': index === props.current }"
      :tabindex="index === active ? 0 : -1"
      :disabled="!isEnabled(index)"
      :aria-current="index === props.current ? 'step' : undefined"
      :aria-label="t('worlds.questionOf', { current: index + 1, total: props.total })"
      @click="select(index)"
      @focus="active = index"
    >
      <span
        class="size-3 rounded-full transition duration-300"
        :class="[
          index <= props.current ? 'bg-brand-500' : 'bg-brand-200',
          { 'group-enabled:group-hover:scale-125': index !== props.current }
        ]"
      />
    </button>
  </div>
</template>
