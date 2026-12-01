<script setup lang="ts">
import type { FormSelectItem } from '~/components/form/FormSelect.vue'

// One profiling question: its label, field and button. ScreenProfiling
// remounts it per field (keyed), so the field is fixed for its lifetime.
const { fieldIndex } = defineProps<{ fieldIndex: number }>()

const { t } = useI18n()
const store = useSurveyStore()
const { instance } = useInstance()

const field = instance.profiling[fieldIndex]!
const inputId = useId()

const multiple = field.kind === 'select' && !!field.multiple
const exclusiveValue = field.kind === 'select' ? field.exclusiveOption : undefined

// Local drafts: the store only receives validated values. `choices` backs
// multiple-choice selects, `text` everything else.
const stored = store.profiling[field.id]
const text = ref(Array.isArray(stored) ? '' : String(stored ?? ''))
const choices = ref<string[]>(Array.isArray(stored) ? [...stored] : [])

const items = computed<FormSelectItem[]>(() =>
  field.kind === 'select'
    ? field.options.map(value => ({ value, label: t(`profiling.options.${field.id}.${value}`) }))
    : []
)

const isValid = computed(() => {
  if (multiple) return choices.value.length > 0

  const value = text.value
  if (!value) return false

  switch (field.kind) {
    case 'number': {
      const number = Number(value)
      return Number.isInteger(number) && number >= field.min && number <= field.max
    }
    case 'postalCode':
      return /^\d{5}$/.test(value)
    case 'select':
      return true
    default:
      return false
  }
})

function onSelect(value: string | string[] | null) {
  if (Array.isArray(value)) choices.value = value
  else text.value = value ?? ''
}

// Stores the draft if it's valid; tells whether it was
function keep() {
  if (!isValid.value) return false
  const value = multiple
    ? choices.value
    : field.kind === 'number' ? Number(text.value) : text.value
  Object.assign(store.profiling, { [field.id]: value })
  return true
}

function submit() {
  if (keep()) store.next()
}

// Going back keeps a valid answer (it's there on coming back); an invalid
// draft is dropped and the stored answer stays
function back() {
  keep()
  store.back()
}
</script>

<template>
  <form
    class="flex w-full flex-col gap-6 md:max-w-md"
    novalidate
    @submit.prevent="submit"
  >
    <label
      :for="inputId"
      class="text-[2.75rem] leading-none font-semibold uppercase md:text-6xl md:leading-[0.96] md:font-bold"
    >
      <!-- The no-break space glues the arrow to the last word: it never wraps alone.
      Inline SVG (not the default mask) so the stroke can be thickened like the design's bold arrow -->
      {{ t(`profiling.fields.${field.id}`) }}<span class="whitespace-nowrap">&nbsp;<UIcon
        name="i-lucide-arrow-right"
        mode="svg"
        class="inline size-[0.85em] align-[-0.1em] md:-my-[0.1em] md:-ms-[0.08em] md:size-[1.05em] md:align-[-0.06em] md:[&_path]:stroke-[3.5]"
      /></span>
    </label>

    <FormNumberField
      v-if="field.kind === 'number'"
      :id="inputId"
      v-model="text"
      :maxlength="3"
      data-autofocus
      class="md:w-38"
    />
    <FormNumberField
      v-else-if="field.kind === 'postalCode'"
      :id="inputId"
      v-model="text"
      :maxlength="5"
      autocomplete="postal-code"
      data-autofocus
      class="md:w-38"
    />
    <FormSelect
      v-else
      :id="inputId"
      :model-value="multiple ? choices : text || null"
      :items="items"
      :multiple="multiple"
      :exclusive-value="exclusiveValue"
      :placeholder="t('profiling.selectPlaceholder')"
      data-autofocus
      class="md:w-84"
      @update:model-value="onSelect"
    />

    <div class="flex gap-3 md:mt-4 md:gap-5">
      <UButton
        :label="t('app.back')"
        variant="outline"
        size="xl"
        class="flex-1 md:w-32 md:flex-none"
        @click="back"
      />
      <UButton
        type="submit"
        :label="t('app.next')"
        :disabled="!isValid"
        size="xl"
        class="flex-1 md:w-32 md:flex-none"
      />
    </div>
  </form>
</template>
