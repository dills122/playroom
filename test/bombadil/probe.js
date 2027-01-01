// Each fixture derives expectations from visitor intent, separately from
// the state it reads from the real controllers and their DOM after a turn.
const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const params = new URLSearchParams(location.search)
const fault = params.has('fault')
const tick = () => new Promise((resolve) => setTimeout(resolve))
const errors = []
document.addEventListener('pr-error', (event) => errors.push(event.detail.error.message), true)

function observe(read, frames = 2) {
  const audit = document.createElement('pre')
  audit.id = 'audit'
  document.body.append(audit)
  let step = 0
  const seen = new Set()
  function report(last) {
    const results = {}
    read((group, name, actual, expected) => {
      if (JSON.stringify(actual) === JSON.stringify(expected)) return
      if (Array.isArray(actual) && Array.isArray(expected)) {
        // Show the first wrong event rather than thousands of matching saves.
        const start = actual.findIndex((v, i) => JSON.stringify(v) !== JSON.stringify(expected[i]))
        const index = start < 0 ? actual.length : start
        name += ' at index ' + index
        actual = actual[index]
        expected = expected[index]
      }
      ;(results[group] ||= []).push({ name, actual: actual ?? null, expected: expected ?? null })
    })
    audit.textContent = JSON.stringify({ step, last, seen: [...seen], errors, results })
    document.body.dataset.settled = 'yes'
  }
  async function act(label, completion) {
    seen.add(label)
    const id = ++step
    document.body.dataset.settled = 'no'
    // Keep the liveness deadline active during asynchronous interruptions.
    if (completion) {
      try { await completion } catch (error) { errors.push(String(error)) }
    }
    // Intent is captured before the native reset listener schedules its
    // timer. Two frames alone can both precede that timer under load.
    await tick()
    await tick()
    // Wait for focus restoration and connected layout after the reset.
    // Layout fixtures also allow ResizeObserver's queued write to run.
    for (let i = 0; i < frames; i++) await new Promise(requestAnimationFrame)
    if (id === step) report(label)
  }
  act('mounted')
  return act
}
