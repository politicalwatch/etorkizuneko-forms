import type { Meta, StoryObj } from '@nuxtjs/storybook'
import { ref } from 'vue'
import TransitionDoor from './TransitionDoor.vue'

// Each click swaps both keyed children (Back plays them in reverse): hinged
// left and right, like the worlds' question column and title
const meta = {
  title: 'Transitions/Door',
  component: TransitionDoor,
  tags: ['autodocs'],
  render: () => ({
    components: { TransitionDoor },
    setup: () => {
      const room = ref(1)
      const reverse = ref(false)
      const go = (by: number) => {
        reverse.value = by < 0
        room.value += by
      }
      return { room, reverse, go }
    },
    template: `
      <div class="relative flex items-center justify-between gap-8 p-8">
        <TransitionDoor hinge="left" :reverse="reverse">
          <div :key="room" class="flex w-80 flex-col gap-4">
            <p class="text-xl">Question block {{ room }}, hinged left</p>
            <div class="flex gap-4">
              <button class="w-32 rounded-full py-2 text-brand-500 ring ring-brand-500" @click="go(-1)">Back</button>
              <button class="w-32 rounded-full bg-brand-500 py-2 text-white" @click="go(1)">Next</button>
            </div>
          </div>
        </TransitionDoor>
        <TransitionDoor hinge="right" :reverse="reverse">
          <p :key="room" class="w-min text-end text-6xl font-bold uppercase">Room {{ room }}</p>
        </TransitionDoor>
      </div>
    `
  })
} satisfies Meta<typeof TransitionDoor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
