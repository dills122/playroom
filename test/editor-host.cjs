// Run inside a clean VS Code extension host with test/editor-host.sh.
const assert = require('node:assert/strict')
const vscode = require('vscode')
exports.run = async () => {
  const ext = vscode.extensions.getExtension('dills122.playroom-theme-tools')
  assert.ok(ext, 'extension loaded')
  await ext.activate()
  const root = vscode.workspace.workspaceFolders[0].uri
  async function sample(file, text, needle, expected) {
    const uri = vscode.Uri.joinPath(root, file)
    await vscode.workspace.fs.writeFile(uri, Buffer.from(text))
    const doc = await vscode.workspace.openTextDocument(uri)
    const pos = doc.positionAt(text.indexOf(needle) + needle.length)
    const list = await vscode.commands.executeCommand(
      'vscode.executeCompletionItemProvider',
      doc.uri,
      pos
    )
    const item = list.items.find((i) => i.label === expected)
    assert.ok(
      item,
      'Missing ' + expected + ' in ' + file + ': ' + list.items.slice(0, 4).map((i) => i.label)
    )
    return { item, doc, pos }
  }
  const { item, doc } = await sample(
    'card.html',
    '<span class="pr-ribbon">Pick</span>',
    'pr-ri',
    'pr-ribbon'
  )
  assert.match(item.detail, /collection.css/)
  assert.equal(doc.getText(item.range.replacing || item.range), 'pr-ribbon')
  await sample('legacy/old.html', '<a class="pr-ti"></a>', 'pr-ti', 'pr-tile')
  const hovers = await vscode.commands.executeCommand(
    'vscode.executeHoverProvider',
    doc.uri,
    doc.positionAt(16)
  )
  assert.match(
    hovers.flatMap((h) => h.contents.map((c) => c.value || c)).join(' '),
    /playroom-theme\/collection\.css/
  )
  const map = await sample('map.html', '<pr-connec', 'pr-connec', 'pr-connected')
  assert.match(map.item.detail, /Connected map/)
  assert.match(map.item.documentation.value, /playroom-theme\/elements\.css/)
  assert.match(map.item.documentation.value, /playroom-theme\/connected\.css/)
  assert.match(map.item.documentation.value, /#connected/)
  assert.match(map.item.documentation.value, /defineConnected/)
  const route = await sample('route.html', '<pr-rou', 'pr-rou', 'pr-route')
  assert.match(route.item.documentation.value, /elements\/#pr-route/)
  assert.doesNotMatch(route.item.documentation.value, /Art button/)
  await sample('tag.html', '<pr-fav', 'pr-fav', 'pr-favorite')
  await sample('attrs.html', '<pr-picture prev', ' prev', 'preview')
  await sample('tone.html', '<pr-button tone="dan">', '="dan', 'danger')
  await sample('night.html', '<aside data-playroom="mid">', '="mid', 'midnight')
  await sample('component.tsx', '<a className="pr-ti"/>', 'pr-ti', 'pr-tile')
  await sample('tokens.css', 'a {color: var(--pr-go)}', '--pr-go', '--pr-gold')
  await sample('overrides.css', '.menu { --pr-nav-ac }', '--pr-nav-ac', '--pr-nav-active')
  await sample('base.css', '@import "playroom-theme/sc";', 'playroom-theme/sc', 'scene.css')
  await sample('theme.html', '<div data-playroom="ar"></div>', '="ar', 'arcade')
  const astro = vscode.extensions.getExtension('astro-build.astro-vscode')
  if (astro) {
    await astro.activate()
    assert.ok(
      (await vscode.languages.getLanguages()).includes('astro'),
      'Astro language registered'
    )
    await sample('card.astro', '<span class="pr-spo"></span>', 'pr-spo', 'pr-spotlight-title')
    console.log('Astro host completion passed')
  }
  await vscode.workspace.fs.writeFile(
    vscode.Uri.joinPath(root, 'result.txt'),
    Buffer.from(
      'VS Code checks passed for HTML, TSX, CSS tokens, stylesheets, palettes and hover' +
        (astro ? ' and Astro' : '') +
        '\n'
    )
  )
}
