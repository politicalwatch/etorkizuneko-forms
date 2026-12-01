import type { Meta, StoryObj } from '@nuxtjs/storybook'
import { ref } from 'vue'
import TransitionElevator from './TransitionElevator.vue'

// Each click swaps the keyed child (Back plays it in reverse); the heading
// around it stays still
const meta = {
  title: 'Transitions/Elevator',
  component: TransitionElevator,
  tags: ['autodocs'],
  render: () => ({
    components: { TransitionElevator },
    setup: () => {
      const floor = ref(1)
      const reverse = ref(false)
      const go = (by: number) => {
        reverse.value = by < 0
        floor.value += by
      }
      return { floor, reverse, go }
    },
    template: `
      <div class="relative flex items-start justify-between gap-8 p-8">
        <TransitionElevator :reverse="reverse">
          <div :key="floor" class="flex flex-col gap-4">
            <p class="text-6xl font-bold uppercase">Floor {{ floor }}</p>
            <div class="flex gap-4">
              <button class="w-32 rounded-full py-2 text-brand-500 ring ring-brand-500" @click="go(-1)">Back</button>
              <button class="w-32 rounded-full bg-brand-500 py-2 text-white" @click="go(1)">Next</button>
            </div>
          </div>
        </TransitionElevator>
        <p class="text-6xl font-bold uppercase">Still</p>
      </div>
    `
  })
} satisfies Meta<typeof TransitionElevator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
