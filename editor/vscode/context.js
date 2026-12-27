// Only inspect the text around the cursor. Don't evaluate template expressions.
const patterns = [
  ['element', /<(pr-[\w-]*)$/],
  ['tone', /(?:^|\s)(?:data-)?tone\s*=\s*["']([\w-]*)$/],
  ['theme', /(?:^|[\s<])data-playroom\s*=\s*["']([\w-]*)$/],
  ['style', /@import\s+["']playroom-theme\/([\w./-]*)$/],
  ['token', /var\(\s*(--pr-[\w-]*)$/],
  ['property', /(?:^|[;{]|style\s*=\s*["'])\s*(--pr-[\w-]*)$/],
  [
    'class',
    /(?:^|[\s<])(?:class|className|class:list)\s*=\s*(?:\{\s*\[?\s*)?["'`][^"'`<>]*?(pr-[\w-]*)$/,
  ],
]
function completion(text) {
  const attr = /<(pr-[\w-]+)\b[^<>]*?\s([a-z-]*)$/.exec(text)
  if (attr) return { kind: 'attribute', tag: attr[1], prefix: attr[2] }
  for (const [kind, re] of patterns) {
    const match = re.exec(text)
    if (!match) continue
    const prefix = match[1]
    if (kind === 'class' && !/[\s"'`]/.test(text.at(-prefix.length - 1))) continue
    return { kind, prefix }
  }
}
module.exports = { completion }
