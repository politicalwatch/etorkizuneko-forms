import type { Meta, StoryObj } from '@nuxtjs/storybook'
import QuestionDots from './QuestionDots.vue'

const meta = {
  title: 'Survey/QuestionDots',
  component: QuestionDots,
  tags: ['autodocs'],
  globals: { surface: 'light' },
  args: {
    total: 6,
    current: 0,
    reached: 0
  }
} satisfies Meta<typeof QuestionDots>

export default meta
type Story = StoryObj<typeof meta>

export const FirstQuestion: Story = {}

export const Halfway: Story = {
  args: { current: 2, reached: 2 }
}

export const LastQuestion: Story = {
  args: { current: 5, reached: 5 }
}

// Went back to the second question after reaching the fifth: the dots up to
// the fifth can be clicked
export const AfterGoingBack: Story = {
  args: { current: 1, reached: 4 }
}
