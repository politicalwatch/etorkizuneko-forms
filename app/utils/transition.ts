import { gsap } from 'gsap'

/*
 * The motions of the swap transitions (TransitionElevator, TransitionDoor:
 * GSAP-driven <Transition>s of a keyed single child where the old and the
 * new one overlap), and helpers for them. The motions are also played by the
 * stage morph (stageMorph), so a screen's content moves the same way there.
 *
 * The "in" motions start from their pose right away (from tweens) and carry
 * no delay: whoever plays them places them in time.
 */

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Takes a leaving element out of the flow, pinned where it is, and makes it
 * inert, so the next one can take its place while it animates out. Call it
 * from the leave hook: the next element isn't inserted yet. Its container
 * must be positioned.
 */
export function pinLeaving(el: HTMLElement) {
  el.inert = true
  gsap.set(el, {
    position: 'absolute',
    top: el.offsetTop,
    left: el.offsetLeft,
    width: el.offsetWidth
  })
}

/** Swapped again mid-way: the next tween starts from where this one stopped. */
export const stopSwap = (el: Element) => gsap.killTweensOf(el)

const BLUR = 'blur(10px)'

/*
 * Elevator: the old one rises out of sight and the next one rises into place
 * from below (in reverse, downwards). How far they travel, in vh: the next
 * one comes from well below, the old one only drifts up as it fades.
 */
const ELEVATOR_ENTER = 30
const ELEVATOR_LEAVE = -8
/** Lets the old one mostly clear the way before the next one comes in. */
export const ELEVATOR_DELAY = 0.3

const elevatorPose = (distance: number, reverse: boolean) =>
  prefersReducedMotion() ? {} : { y: `${reverse ? -distance : distance}vh`, filter: BLUR }

export const elevatorIn = (el: Element, reverse = false) =>
  gsap.from(el, {
    ...elevatorPose(ELEVATOR_ENTER, reverse),
    opacity: 0,
    duration: 0.75,
    ease: 'power3.out'
  })

export const elevatorOut = (el: Element, reverse = false) =>
  gsap.to(el, {
    ...elevatorPose(ELEVATOR_LEAVE, reverse),
    opacity: 0,
    duration: 0.45,
    ease: 'power2.in'
  })

/*
 * Door: the old one swings open towards the viewer on a hinge at one side,
 * and the next one swings shut into place from behind (in reverse, the other
 * way round). Below md (stacked mobile layout, where a side hinge makes
 * little sense) they zoom instead.
 */
export type Hinge = 'left' | 'right'

const DOOR_ANGLE = 75
const DOOR_PERSPECTIVE = 900
// Mobile zoom: scale when towards the viewer / behind. The next one comes
// from well behind, so the move reads (as with the elevator's distance)
const ZOOM_TOWARDS = 1.4
const ZOOM_BEHIND = 0.5
// Tailwind's md: where the layout goes side by side
const DOOR_MEDIA = '(min-width: 48rem)'
/** Lets the old one mostly clear the way before the next one comes in. */
export const DOOR_DELAY = 0.5
const DOOR_ENTER = 1.1
/** Seconds a door swap takes, from the old one leaving to the next one in place. */
export const DOOR_SWAP = DOOR_DELAY + DOOR_ENTER

// Where the element is: open towards the viewer, or behind its place.
// Origin and depth are set, not tweened (a tweened origin would slide the hinge)
function doorPose(el: Element, hinge: Hinge, towards: boolean) {
  if (prefersReducedMotion()) return {}

  if (!window.matchMedia(DOOR_MEDIA).matches) {
    gsap.set(el, { transformOrigin: 'center center' })
    return { scale: towards ? ZOOM_TOWARDS : ZOOM_BEHIND, filter: BLUR }
  }

  // rotateY > 0 sends the right side away from the viewer: the free edge
  // comes forward with a negative angle on a left hinge, a positive one on a
  // right one
  const forward = hinge === 'left' ? -DOOR_ANGLE : DOOR_ANGLE
  gsap.set(el, { transformOrigin: `${hinge} center`, transformPerspective: DOOR_PERSPECTIVE })
  return { rotationY: towards ? forward : -forward, filter: BLUR }
}

/*
 * Opacity runs on its own curve, not the movement's: tied together, the next
 * one only showed up once it had nearly landed, and the old one was gone
 * before it had swung, so the move didn't read. Here the next one is visible
 * through most of its swing, and the old one fades only near the end of its.
 */

export const doorIn = (el: Element, hinge: Hinge, reverse = false) =>
  gsap.timeline()
    // From behind (from the viewer's side in reverse)
    .from(el, { ...doorPose(el, hinge, reverse), duration: DOOR_ENTER, ease: 'power3.out' }, 0)
    .from(el, { opacity: 0, duration: 0.45, ease: 'power1.out' }, 0)

export const doorOut = (el: Element, hinge: Hinge, reverse = false) =>
  gsap.timeline()
    .to(el, { ...doorPose(el, hinge, !reverse), duration: 0.7, ease: 'power2.in' }, 0)
    .to(el, { opacity: 0, duration: 0.7, ease: 'power3.in' }, 0)
