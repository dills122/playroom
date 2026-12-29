const vscode = require('vscode')
const { completion } = require('./context')
const { css, inspect, registration } = require('./imports')
const guide = 'https://dills122.github.io/playroom/docs/components/#'
const reference = 'https://dills122.github.io/playroom/docs/elements/#'
const useLiveTag = (tag, spec) => spec?.binding && tag !== 'pr-' + spec.guide
const markup = ['html', 'astro', 'vue', 'svelte', 'javascriptreact', 'typescriptreact']
const languages = [...markup, 'css', 'tailwindcss', 'scss']

// Resolve the package beside the edited file before trying a hoisted copy.
// Read JSON only. Nothing from the consumer's workspace is executed.
async function catalogFor(doc) {
  const folder = vscode.workspace.getWorkspaceFolder(doc.uri)
  if (!folder) return
  let dir = vscode.Uri.joinPath(doc.uri, '..')
  while (dir.path.length >= folder.uri.path.length) {
    const base = vscode.Uri.joinPath(dir, 'node_modules', 'playroom-theme')
    try {
      const file = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(base, 'package.json'))
      const pkg = JSON.parse(Buffer.from(file).toString())
      if (pkg.name !== 'playroom-theme') return
      if (pkg.exports?.['./catalog.json'] === './catalog.json') {
        const data = JSON.parse(
          Buffer.from(
            await vscode.workspace.fs.readFile(vscode.Uri.joinPath(base, 'catalog.json'))
          ).toString()
        )
        if (data.schema === 1 && data.version === pkg.version) return data
      }
      // v0.14.0 predates the catalog but ships the same CSS.
      if (pkg.version === '0.14.0') return require('./catalog.json')
      return
    } catch (error) {
      if (error.code !== 'FileNotFound' && error.code !== 'ENOENT') return
    }
    const parent = vscode.Uri.joinPath(dir, '..')
    if (parent.path === dir.path) break
    dir = parent
  }
}
function prefix(doc, pos) {
  return doc
    .getText(new vscode.Range(new vscode.Position(Math.max(0, pos.line - 8), 0), pos))
    .slice(-2048)
}
function exampleUrl(name, spec, id) {
  return useLiveTag(name, spec) ? reference + encodeURIComponent(name) : guide + encodeURIComponent(id)
}
function describe(data, name, element = false) {
  const spec = element && data.elements?.[name]
  const { style, guide: id } = spec || data.classes[name]
  const entry = data.guides[id]
  const content = new vscode.MarkdownString()
  const live = useLiveTag(name, spec)
  content.appendText((live ? name : entry.title) + ' · ' + (style === 'playroom.css' ? 'Core' : style))
  content.appendMarkdown('\n\n')
  content.appendText(spec?.description || entry.description)
  const sheets = spec && data.styles?.includes('elements.css') ? ['elements.css', style] : [style]
  content.appendCodeblock(css(sheets), 'css')
  if (spec) {
    if (spec.native) content.appendText('Native child matching ' + spec.native + '\n')
    content.appendCodeblock(registration([name]), 'js')
  } else if (entry.scripts.length)
    content.appendText('Example scripts: ' + entry.scripts.join(', ') + '\n')
  const url = exampleUrl(name, spec, id)
  content.appendMarkdown('\n\n[Open example and dependencies](' + url + ')')
  return content
}
function activate(context) {
  const cache = new Map()
  async function data(doc) {
    const key = vscode.Uri.joinPath(doc.uri, '..').toString()
    if (!cache.has(key)) cache.set(key, catalogFor(doc))
    return cache.get(key)
  }
  const watcher = vscode.workspace.createFileSystemWatcher(
    '**/node_modules/playroom-theme/{catalog,package}.json'
  )
  for (const event of ['onDidChange', 'onDidCreate', 'onDidDelete'])
    watcher[event](() => cache.clear())
  const completions = vscode.languages.registerCompletionItemProvider(
    languages,
    {
      async provideCompletionItems(doc, pos) {
        const info = completion(prefix(doc, pos))
        if (!info) return
        const catalog = await data(doc)
        if (!catalog) return
        const names = {
          element: Object.keys(catalog.elements || {}),
          attribute: catalog.elements?.[info.tag]?.attributes || [],
          tone: catalog.tones || [],
          class: Object.keys(catalog.classes),
          token: catalog.tokens,
          property: [...catalog.tokens, ...Object.keys(catalog.overrides || {})],
          theme: catalog.presets,
          style: catalog.styles,
        }
        const rest = doc.lineAt(pos.line).text.slice(pos.character)
        const suffix = rest.match(info.kind === 'style' ? /^[\w./-]*/ : /^[\w-]*/)[0]
        const range = new vscode.Range(
          pos.translate(0, -info.prefix.length),
          pos.translate(0, suffix.length)
        )
        return names[info.kind]
          .filter((n) => n.startsWith(info.prefix))
          .map((n) => {
            const item = new vscode.CompletionItem(
              n,
              info.kind === 'class'
                ? vscode.CompletionItemKind.Class
                : vscode.CompletionItemKind.Value
            )
            item.range = range
            item.detail = 'Playroom ' + info.kind
            if (info.kind === 'property')
              item.detail = catalog.overrides?.[n]?.join(', ') || 'Playroom theme token'
            if (info.kind === 'class' || info.kind === 'element') {
              const record = info.kind === 'class' ? catalog.classes[n] : catalog.elements[n]
              item.detail =
                (useLiveTag(n, record) ? n : catalog.guides[record.guide].title) +
                ' · ' +
                (record.style === 'playroom.css' ? 'Core' : record.style)
              item.documentation = describe(catalog, n, info.kind === 'element')
            }
            return item
          })
      },
    },
    '-',
    '/',
    '"',
    "'"
  )
  const hovers = vscode.languages.registerHoverProvider(languages, {
    async provideHover(doc, pos) {
      const range = doc.getWordRangeAtPosition(pos, /[\w-]+/)
      if (!range) return
      const name = doc.getText(range)
      if (!name.startsWith('pr-')) return
      const catalog = await data(doc)
      if (catalog?.elements?.[name] && /<\/?$/.test(prefix(doc, range.start)))
        return new vscode.Hover(describe(catalog, name, true), range)
      if (catalog?.classes[name]) return new vscode.Hover(describe(catalog, name), range)
    },
  })
  const copy = vscode.commands.registerCommand('playroom.copyImports', async () => {
    const editor = vscode.window.activeTextEditor
    const catalog = editor && (await data(editor.document))
    if (!catalog)
      return vscode.window.showInformationMessage(
        'Open a file in a workspace with playroom-theme installed.'
      )
    const report = inspect(
      editor.document.getText(editor.selection.isEmpty ? undefined : editor.selection),
      catalog
    )
    if (!report.imports)
      return vscode.window.showInformationMessage('No known Playroom classes or tags found.')
    await vscode.env.clipboard.writeText(report.imports)
    const message = 'Copied Playroom CSS imports.' +
      (report.elements.length ? ' Hover a tag for its JavaScript registration.' : '')
    if (report.unknown.length)
      vscode.window.showWarningMessage(
        message + ' Unknown classes include ' + report.unknown.join(', ') + '.'
      )
    else vscode.window.showInformationMessage(message)
  })
  const open = vscode.commands.registerCommand('playroom.openGuide', async () => {
    const editor = vscode.window.activeTextEditor
    const catalog = editor && (await data(editor.document))
    const range = editor?.document.getWordRangeAtPosition(editor.selection.active, /[\w-]+/)
    const name = range ? editor.document.getText(range) : ''
    const cls = catalog?.classes?.[name]
    const tag = catalog?.elements?.[name]
    const spec = tag && (!cls || /<\/?$/.test(prefix(editor.document, range.start))) ? tag : cls
    const url = exampleUrl(name, spec, spec?.guide || 'get-started')
    return vscode.env.openExternal(vscode.Uri.parse(url))
  })
  context.subscriptions.push(watcher, completions, hovers, copy, open)
}
module.exports = { activate }
