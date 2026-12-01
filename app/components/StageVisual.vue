<script setup lang="ts">
/*
 * The central animation, drawn by the app-wide player (useStage): which loop
 * it plays is up to the page, so every copy shows the same frame. Decorative.
 *
 * The frames leave a margin around the blob (it spans ~85% of them) so its
 * glow fades out inside the frame instead of being cut at the edge. Boxes are
 * sized for the blob to keep its look: ~1.125× what the blob alone would take.
 */
const stage = useStage()
const { ready } = stage
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

// The backing store follows the displayed size (sharp on any screen density),
// up to the frames' own size
function fit(el: HTMLCanvasElement) {
  const px = Math.min(Math.round(el.clientWidth * devicePixelRatio), stage.size)
  if (px && el.width !== px) {
    el.width = el.height = px
    stage.redraw(el)
  }
}

let observer: ResizeObserver | undefined

onMounted(() => {
  const el = canvas.value!
  fit(el)
  stage.attach(el)
  observer = new ResizeObserver(() => fit(el))
  observer.observe(el)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  stage.detach(canvas.value!)
})
</script>

<template>
  <!-- data-stage: found by the stage morph (stageMorph) -->
  <div
    class="pointer-events-none relative aspect-square w-full max-w-81"
    aria-hidden="true"
    data-stage
  >
    <canvas
      ref="canvas"
      class="absolute inset-0 size-full transition-opacity duration-500"
      :class="ready ? 'opacity-100' : 'opacity-0'"
    />
  </div>
</template>
