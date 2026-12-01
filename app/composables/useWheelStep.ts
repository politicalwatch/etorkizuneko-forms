/*
 * Wheel or trackpad over an element as discrete steps: one gesture, one step
 * (down: forward, up: back). Desktop only (a fine pointer, md and up): on
 * touch screens a swipe there must stay a page scroll.
 *
 * A gesture is a run of wheel events; a trackpad keeps sending them for a
 * while after the fingers lift (momentum). After a step, the wheel is held
 * until the step's transition has had its time and the gesture has died
 * out, so one swipe can't step twice.
 */

// Scroll distance (px) that makes a step: more than a stray nudge, about one
// mouse wheel notch
const STEP_DISTANCE = 40
// Quiet time (ms) that ends a gesture
const GESTURE_GAP = 250
// Tailwind's md, with a mouse or trackpad
const DESKTOP_MEDIA = '(min-width: 48rem) and (pointer: fine)'

export function useWheelStep(
  target: Readonly<Ref<HTMLElement | null>>,
  {
    onStep,
    // How long (ms) a step's transition takes: no new step before it's over
    holdMs
  }: {
    onStep: (direction: 1 | -1) => void
    holdMs: number
  }
) {
  let distance = 0
  let lastEvent = 0
  let heldUntil = 0

  function onWheel(event: WheelEvent) {
    if (!window.matchMedia(DESKTOP_MEDIA).matches) return
    // Nothing else should move: not the page, not anything under the pointer
    event.preventDefault()

    const now = event.timeStamp
    const newGesture = now - lastEvent > GESTURE_GAP
    lastEvent = now
    if (newGesture) distance = 0
    // Held: wait for this gesture to end after the transition
    if (now < heldUntil || (heldUntil && !newGesture)) return
    heldUntil = 0

    // Lines or pages (some mice, Firefox) count as a full step
    distance += event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : Math.sign(event.deltaY) * STEP_DISTANCE
    if (Math.abs(distance) < STEP_DISTANCE) return

    const direction = distance > 0 ? 1 : -1
    distance = 0
    heldUntil = now + holdMs
    onStep(direction)
  }

  watch(target, (el, _, onCleanup) => {
    if (!el) return
    // Not passive: it has to stop the page from scrolling
    el.addEventListener('wheel', onWheel, { passive: false })
    onCleanup(() => el.removeEventListener('wheel', onWheel))
  }, { immediate: true })
}
