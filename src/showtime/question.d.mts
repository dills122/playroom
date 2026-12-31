export type Lesson =
  | HTMLTemplateElement
  | readonly [
      prompt: string,
      answers: readonly string[],
      correctIndex: number,
      hint: string,
      explanation: string,
    ]
export function question(
  dialog: HTMLDialogElement,
  options: {
    title: string
    lesson: Lesson
    complete?: () => string | void
    react?: (status: HTMLElement, action: 'stamp' | 'shake', options: { contain: 'auto' }) => void
    suffix?: string
  },
): void
