import { defineStore } from 'pinia'
import type { InstanceDefinition } from '#shared/survey/instance'
import type { ProfilingFieldId, ProfilingValue } from '#shared/survey/profiling'
import { resolveProfile, type Answers } from '#shared/survey/scoring'
import { buildSteps, stepKey } from '#shared/survey/steps'

export type ProfilingAnswers = Partial<Record<ProfilingFieldId, ProfilingValue>>

function emptyProfiling(instance: InstanceDefinition): ProfilingAnswers {
  return Object.fromEntries(instance.profiling.map(field => [
    field.id,
    field.kind === 'select' && field.multiple ? [] : null
  ]))
}

export const useSurveyStore = defineStore('survey', () => {
  const { instance } = useInstance()

  const steps = buildSteps(instance)
  const questionCount = instance.worlds.reduce((total, world) => total + world.questions.length, 0)

  const profiling = ref<ProfilingAnswers>(emptyProfiling(instance))
  const answers = ref<Answers>({})

  const stepIndex = ref(0)
  const step = computed(() => steps[stepIndex.value]!)
  const nextStep = computed(() => steps[stepIndex.value + 1] ?? null)
  // Which way the last move went: the screens play their swaps in reverse
  // when going back
  const direction = ref<'forward' | 'back'>('forward')

  // Furthest step reached: saved as how far the response got, so going back
  // doesn't make it look shorter than it is
  const reachedIndex = ref(0)
  const reachedStepId = computed(() => stepKey(instance, steps[reachedIndex.value]!))

  // Signed reference to this response's Notion row, set by the first save
  // (useResponsePersistence). Lives only in memory: a reload starts a new one.
  const responseToken = ref<string | null>(null)
  // Set when responses can't be saved (useResponsePersistence checks on
  // load): the survey can't be started then
  const saveUnavailable = ref(false)

  // Id of the winning result profile
  const result = computed(() => resolveProfile(instance.profiles, answers.value))

  /**
   * Progress (0–1) shown on the side ruler, or null when the screen shows
   * none. Each section (profiling / worlds) runs 0 → 100% on its own.
   */
  const progress = computed<number | null>(() => {
    const current = step.value
    switch (current.kind) {
      case 'profiling':
        return current.fieldIndex / (instance.profiling.length - 1)
      case 'splash':
        return current.position === 'before' ? 0 : 1
      case 'question':
        return current.flatIndex / (questionCount - 1)
      default:
        return null
    }
  })

  // Past the last question: the ruler shows fully lit, without a percentage
  const finished = computed(() => ['result', 'thanks', 'outro'].includes(step.value.kind))

  function next() {
    if (stepIndex.value >= steps.length - 1) return
    direction.value = 'forward'
    stepIndex.value++
    reachedIndex.value = Math.max(reachedIndex.value, stepIndex.value)
  }

  /**
   * Back to the previous profiling field or question (from the first field,
   * to the intro). Never across a splash: they close a section, so the first
   * question doesn't lead back into the profiling.
   */
  const canGoBack = computed(() => {
    const previous = steps[stepIndex.value - 1]
    return !!previous && previous.kind !== 'splash'
  })

  function back() {
    if (!canGoBack.value) return
    direction.value = 'back'
    stepIndex.value--
  }

  const questionStepIndex = (worldIndex: number, questionIndex: number) =>
    steps.findIndex(step =>
      step.kind === 'question' && step.worldIndex === worldIndex && step.questionIndex === questionIndex
    )

  /**
   * The furthest question of a world reached so far (0-based), or -1 if the
   * world hasn't been reached: the questions up to it can be jumped to.
   */
  function lastReachedQuestion(worldIndex: number) {
    return steps.filter((step, index) =>
      step.kind === 'question' && step.worldIndex === worldIndex && index <= reachedIndex.value
    ).length - 1
  }

  /** Jumps to a question already reached (QuestionDots), either way. */
  function goToQuestion(worldIndex: number, questionIndex: number) {
    const index = questionStepIndex(worldIndex, questionIndex)
    if (index < 0 || index > reachedIndex.value || index === stepIndex.value) return
    direction.value = index < stepIndex.value ? 'back' : 'forward'
    stepIndex.value = index
  }

  /**
   * Jumps to another world already reached (the wheel over the animation, on
   * desktop). It lands on the world's first question; the dots lead on from
   * there. Except the furthest world reached: back to the question where the
   * person left off.
   */
  function goToWorld(worldIndex: number) {
    const current = step.value
    if (current.kind !== 'question' || current.worldIndex === worldIndex) return
    const last = lastReachedQuestion(worldIndex)
    if (last < 0) return
    const reached = steps[reachedIndex.value]!
    const isFurthest = reached.kind === 'question' && reached.worldIndex === worldIndex
    goToQuestion(worldIndex, isFurthest ? last : 0)
  }

  function reset() {
    profiling.value = emptyProfiling(instance)
    answers.value = {}
    stepIndex.value = 0
    reachedIndex.value = 0
    direction.value = 'forward'
    responseToken.value = null
  }

  return { profiling, answers, stepIndex, step, nextStep, direction, reachedStepId, responseToken, saveUnavailable, result, progress, finished, canGoBack, next, back, lastReachedQuestion, goToQuestion, goToWorld, reset }
})
