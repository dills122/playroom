export function guide(
  output,
  { welcome = output.textContent, hints = [], portrait, poses = {}, repeat, hint } = {}
) {
  let step = 0,
    instruction
  if (!output.hasAttribute('role')) output.setAttribute('role', 'status')
  function say(message, state = 'instruction') {
    if (state === 'instruction') {
      instruction = message
      step = 0
    }
    output.dataset.feedback = state
    output.textContent = message
    if (portrait && poses[state]) portrait.src = poses[state]
  }
  function clue(message = hints[Math.min(step++, hints.length - 1)]) {
    if (message != null) say(message, 'hint')
  }
  const more = () => clue(),
    again = () => say(instruction, 'repeat')
  repeat?.addEventListener('click', again)
  hint?.addEventListener('click', more)
  say(welcome)
  return {
    say,
    repeat: again,
    hint: clue,
    celebrate: (text) => say(text, 'complete'),
    destroy() {
      repeat?.removeEventListener('click', again)
      hint?.removeEventListener('click', more)
    },
  }
}
