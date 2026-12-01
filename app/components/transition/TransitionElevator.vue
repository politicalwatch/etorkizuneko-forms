<script setup lang="ts">
import { gsap } from 'gsap'

/*
 * "Elevator" swap for a keyed single child: the old one rises out of sight
 * and the next one rises into place from below, both through blur and fade,
 * while everything around stays still. They overlap: the leaving one is taken
 * out of the flow where it was (so the parent must be positioned) and made
 * inert. In reverse (going back) it runs downwards: the old one sinks and the
 * previous one comes down from above. With prefers-reduced-motion it is a
 * plain crossfade. The motions live in utils/transition.ts.
 */
const { reverse = false } = defineProps<{
  reverse?: boolean
}>()

function onEnter(el: Element, done: () => void) {
  elevatorIn(el, reverse)
    .delay(ELEVATOR_DELAY)
    .eventCallback('onComplete', () => {
      gsap.set(el, { clearProps: 'transform,filter,opacity' })
      done()
    })
}

function onLeave(el: Element, done: () => void) {
  pinLeaving(el as HTMLElement)
  elevatorOut(el, reverse).eventCallback('onComplete', done)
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
