import { gsap } from 'gsap'
import { DOOR_DELAY, ELEVATOR_DELAY, doorIn, doorOut, elevatorIn, elevatorOut, type Hinge } from './transition'

/*
 * Stage morph: between the splashes and the worlds, the central animation
 * (StageVisual, marked data-stage) is one element moving from one screen to
 * the next, not two screens swapping. The next screen is laid over the
 * current one, transparent; its copy of the animation (which draws the same
 * frame, useStage) starts exactly over the current one, hidden, and glides
 * and scales into its own place. Around it, the current screen's content
 * leaves and the next one's comes in, each with the motion it has elsewhere:
 * doors for the worlds' content (marked data-door with its hinge), the
 * elevator for the rest.
 */

const STAGE = '[data-stage]'
const GLIDE = 1.2

/** The elements around the stage in its screen: its siblings, and those of each ancestor up to the root. */
function aroundStage(root: Element, stage: Element) {
  const around: HTMLElement[] = []
  for (let node = stage; node !== root && node.parentElement; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && sibling instanceof HTMLElement) around.push(sibling)
    }
  }
  return around
}

const hingeOf = (el: HTMLElement) => el.dataset.door as Hinge | undefined

/**
 * Paused timeline of the morph from the screen in `from` to the one in `to`
 * (progress 0: as `from` looks; 1: as `to` does). Run it in a gsap.context:
 * it also hides the current animation for good, and reverting the context
 * shows it again.
 */
export function stageMorph(from: Element, to: Element): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true })
  const leaving = from.querySelector(STAGE)
  const arriving = to.querySelector(STAGE)
  if (!leaving || !arriving) return timeline

  // Measured before any from-pose is set
  const a = leaving.getBoundingClientRect()
  const b = arriving.getBoundingClientRect()

  gsap.set(leaving, { autoAlpha: 0 })
  timeline.from(arriving, {
    x: a.left + a.width / 2 - (b.left + b.width / 2),
    y: a.top + a.height / 2 - (b.top + b.height / 2),
    scale: a.width / b.width,
    duration: GLIDE,
    ease: 'power2.inOut'
  }, 0)

  for (const el of aroundStage(from, leaving)) {
    const hinge = hingeOf(el)
    timeline.add(hinge ? doorOut(el, hinge) : elevatorOut(el), 0)
  }
  for (const el of aroundStage(to, arriving)) {
    const hinge = hingeOf(el)
    timeline.add(hinge ? doorIn(el, hinge) : elevatorIn(el), hinge ? DOOR_DELAY : ELEVATOR_DELAY)
  }

  return timeline
}
