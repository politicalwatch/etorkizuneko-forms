import { gsap } from 'gsap'
import { Observer } from 'gsap/Observer'

// Share of the travel past which letting go completes the move
const THRESHOLD = 0.25
// Seconds the move takes to catch up with the input: turns wheel steps into a glide
const SCRUB_SMOOTHING = 0.3
// A wheel or trackpad has no "let go": seconds of quiet that count as one.
// Long enough to scrub back and forth across wheel notches and trackpad
// strokes (at 0.15 s the move settled between any two of them)
const WHEEL_SETTLE = 0.8

const FORWARD_KEYS = ['ArrowDown', 'PageDown', ' ']

export interface ScrollAdvanceOptions {
  /**
   * Builds the move to the next step as a paused timeline (progress 0: as
   * now; 1: the next step in place). Called inside a gsap.context, reverted
   * when the move is dropped or rebuilt (on resize, as it may measure).
   */
  build: (cover: HTMLElement) => gsap.core.Timeline
  /** The move is going to complete (let go past THRESHOLD, a key, advance()). */
  onCommit?: () => void
  /** The move has completed. */
  onAdvance: () => void
}

/**
 * Scroll-driven move to the next step. `cover` holds the next screen, laid
 * over the current one: while it is mounted, scrolling (wheel, trackpad or
 * swipe) plays the move built for it, following the input. Letting go past
 * THRESHOLD completes the move and calls `onAdvance`; before that, it falls
 * back. Scrolling all the way through completes it too. With a wheel or
 * trackpad, WHEEL_SETTLE of quiet counts as letting go. Arrow down, Page
 * down and Space, or `advance()` (e.g. from a button), play the whole move.
 */
export function useScrollAdvance(
  cover: MaybeRefOrGetter<HTMLElement | null>,
  { build, onCommit, onAdvance }: ScrollAdvanceOptions
) {
  let timeline: gsap.core.Timeline | null = null
  let observer: Observer | undefined
  let progress = 0
  let advancing = false

  function moveTo(target: number, duration: number, ease: string, onComplete?: () => void) {
    if (!timeline) return
    gsap.to(timeline, { progress: target, duration, ease, overwrite: true, onComplete })
  }

  // delta in px, positive = forward
  function scrubBy(delta: number) {
    if (advancing) return
    progress = gsap.utils.clamp(0, 1, progress + delta / window.innerHeight)
    if (progress === 1) advance()
    else moveTo(progress, SCRUB_SMOOTHING, 'power3.out')
  }

  function release() {
    if (advancing) return
    if (progress >= THRESHOLD) {
      advance()
    } else {
      progress = 0
      moveTo(0, 0.4, 'power2.out')
    }
  }

  function advance() {
    if (advancing || !timeline) return
    advancing = true
    observer?.disable()
    onCommit?.()
    // The rest of the move at its own pace: shorter when partly done
    moveTo(1, timeline.duration() * (1 - timeline.progress()), 'none', onAdvance)
  }

  function onKeydown(event: KeyboardEvent) {
    if (!FORWARD_KEYS.includes(event.key) || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
    event.preventDefault()
    advance()
  }

  watch(() => toValue(cover), (el, _, onCleanup) => {
    if (!el) return
    const element = el

    progress = 0
    advancing = false

    let context = gsap.context(() => {
      timeline = build(element)
    })

    // The move may depend on the layout (the stage morph measures where the
    // animation is): rebuild it where it was
    function rebuild() {
      if (advancing) return
      gsap.killTweensOf(timeline)
      context.revert()
      context = gsap.context(() => {
        timeline = build(element)
      })
      timeline!.progress(progress)
    }

    gsap.registerPlugin(Observer)
    observer = Observer.create({
      target: window,
      type: 'wheel,touch',
      // Wheel down reads like a swipe up: both give a negative deltaY
      wheelSpeed: -1,
      // No native scroll or pull-to-refresh meanwhile, but taps still click
      preventDefault: true,
      allowClicks: true,
      onChangeY: self => scrubBy(-self.deltaY),
      // Finger lifted
      onRelease: release,
      // Wheel / trackpad gone quiet (a still finger isn't a release)
      onStop: (self) => {
        if (self.event.type === 'wheel') release()
      },
      onStopDelay: WHEEL_SETTLE
    })
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('resize', rebuild)

    onCleanup(() => {
      observer?.kill()
      observer = undefined
      window.removeEventListener('keydown', onKeydown)
      window.removeEventListener('resize', rebuild)
      gsap.killTweensOf(timeline)
      context.revert()
      timeline = null
    })
  })

  return { advance }
}

/**
 * The plain move: the next screen rises from the bottom over the current one
 * (with prefers-reduced-motion, it fades in).
 */
export function coverRise(cover: HTMLElement): gsap.core.Timeline {
  return gsap.timeline({ paused: true }).fromTo(
    cover,
    prefersReducedMotion() ? { autoAlpha: 0 } : { yPercent: 100 },
    { ...(prefersReducedMotion() ? { autoAlpha: 1 } : { yPercent: 0 }), duration: 0.85, ease: 'power2.inOut' }
  )
}
