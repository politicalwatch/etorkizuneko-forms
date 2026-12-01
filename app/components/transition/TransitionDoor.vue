<script setup lang="ts">
import { gsap } from 'gsap'
import type { Hinge } from '~/utils/transition'

/*
 * "Door" swap for a keyed single child: the old one swings open towards the
 * viewer on a hinge at one side, and the next one swings shut into place
 * from behind, both through blur and fade. Below md (stacked mobile layout,
 * where a side hinge makes little sense) the old one zooms towards the viewer
 * instead and the next one zooms in from behind. They overlap: the leaving
 * one is taken out of the flow where it was (so the parent must be
 * positioned) and made inert. In reverse (going back) the moves swap: the old
 * one swings back behind and the previous one in from the viewer's side. With
 * prefers-reduced-motion it is a plain crossfade. The motions live in
 * utils/transition.ts.
 */
const { hinge = 'left', reverse = false } = defineProps<{
  // Side the door turns on
  hinge?: Hinge
  reverse?: boolean
}>()

function onEnter(el: Element, done: () => void) {
  doorIn(el, hinge, reverse)
    .delay(DOOR_DELAY)
    .eventCallback('onComplete', () => {
      gsap.set(el, { clearProps: 'transform,transform-origin,filter,opacity' })
      done()
    })
}

function onLeave(el: Element, done: () => void) {
  pinLeaving(el as HTMLElement)
  doorOut(el, hinge, reverse).eventCallback('onComplete', done)
}
</script>

<template>
  <Transition
    :css="false"
    @enter="onEnter"
    @leave="onLeave"
    @enter-cancelled="stopSwap"
    @leave-cancelled="stopSwap"
  >
    <slot />
  </Transition>
</template>
