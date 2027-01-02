// The same inventory drives registration, TypeScript, editor hints, the guide and CEM.
const { buildSync } = require('esbuild')
const { writeFileSync: write } = require('node:fs')
const native = {
  swatch: 'button',
  tile: 'a,button',
  orb: 'button,a',
  'light-pad': 'button',
  stamp: 'button',
  object: 'button,a',
  meter: 'progress',
  dial: 'output',
  button: 'button,a,input',
  'tool-button': 'button,a',
  choice: 'label',
  radio: 'label',
  label: 'label',
  input: 'input,select,textarea',
  select: 'select',
  range: 'input[type=range]',
  progress: 'progress',
  data: 'table',
  command: 'dialog',
  dialog: 'dialog',
  viewer: 'dialog',
  question: 'dialog',
  drawer: 'dialog',
  viewport: 'iframe',
  favorite: 'button',
  hotspot: 'button,a',
  signpost: 'button,a',
  nav: 'nav',
  field: 'label,fieldset',
  tabs: '[role=tablist]',
  'filter-bar': 'form',
}
// module, public helper, element adapter (if signatures differ)
const bindings = {
  scene: ['playroom'],
  picker: ['playroom'],
  grid: ['playroom'],
  catalog: ['collection'],
  inspector: ['collection'],
  path: ['progress'],
  routes: ['progress', 'pages', 'routes'],
  picture: ['picture'],
  activity: ['activity'],
  tabs: ['studio'],
  toast: ['studio', 'toastQueue', 'toast'],
  command: ['studio', 'commands'],
  split: ['studio', 'splitPane'],
  data: ['table', 'sortable'],
  arch: ['art', 'archedTitle'],
  'scene-dial': ['art', 'sceneDial'],
  pages: ['art', 'turnPage'],
  thread: ['art'],
  composition: ['composition'],
  direction: ['direction'],
  'fit-screen': ['direction', 'fitScreen'],
  movable: ['direction'],
  atlas: ['atlas'],
  connected: ['connected'],
  sequence: ['sequence'],
  viewer: ['viewer'],
  viewport: ['viewport'],
  guide: ['guide'],
  ...Object.fromEntries(
    ['connect', 'route', 'match', 'pattern', 'place', 'storyboard', 'actions', 'directory'].map(
      (k) => [k, ['world']]
    )
  ),
  dialog: [],
  favorite: [],
  drawer: [],
  question: ['question'],
}
// Some controllers have their own live tag example and a related design guide.
// Describe the tag in editors, even when the design guide covers a different pattern.
const descriptions = {
  activity: 'Start or replay an activity and keep scheduled work tied to the current session.',
  connect: 'Draw lines between existing targets on a board. Use pr-connected for a complete map project.',
  direction: 'Position the same controls in different wide and tall layouts.',
  grid: 'Move between buttons with the arrow keys. Set columns to match the grid. Add skip-unavailable to move past disabled or hidden choices.',
  route: 'Let visitors complete stops in order. Use pr-routes for navigation between pages.',
  routes: 'Switch pages with links that match the data-page keys.',
  'scene-dial': 'Choose a station and point the dial to the active button.',
  viewport: 'Resize a preview iframe while keeping its page loaded.',
}
const additional = {
  'scene-dial': ['dial-hand'],
  select: ['select', 'pr-input'],
  radio: ['radio', 'pr-choice'],
  picker: ['choice'],
  grid: ['board'],
  routes: ['path'],
  activity: ['stage'],
  direction: ['fluid'],
  'fit-screen': ['reserve'],
  movable: ['drawer'],
  atlas: ['atlas', 'pr-scene'],
  connected: ['world'],
  sequence: ['pager'],
  viewport: ['viewer'],
  question: ['question', 'pr-dialog'],
  ...Object.fromEntries(
    ['connect', 'route', 'match', 'pattern', 'place', 'storyboard', 'actions']
      .map((k) => [k, 'object'])
      .map(([k, v]) => [k, [v]])
  ),
}
// pr-change reports a new choice by the visitor. pr-update goes with every change call.
const choices = ['activity', 'atlas', 'catalog', 'connected', 'favorite', 'inspector', 'match', 'pages',
  'path', 'picker', 'place', 'route', 'scene-dial', 'sequence', 'split', 'tabs', 'viewer']
const drawings = ['composition', 'direction', 'fit-screen', 'routes']
const componentName = (id) =>
  id
    .split('-')
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join('')
function signature(id, mod, fn) {
  const helper =
    mod &&
    'typeof import("' +
      (['playroom', 'collection', 'progress'].includes(mod)
        ? './' + mod + '.js'
        : mod === 'picture'
          ? '../src/elements/picture.mjs'
          : '../src/showtime/' + mod + '.mjs') +
      '").' +
      fn
  const type = (i) => 'NonNullable<Parameters<' + helper + '>[' + i + ']>'
  const options =
    {
      grid: '{ columns?: number; skipUnavailable?: boolean }',
      picker: '{ active?: number; change?: ' + type(2) + ' }',
      atlas: '{ key?: string; change?: ' + type(2) + ' }',
      movable: '{ handle?: ' + type(1) + ' }',
      connected: '{ project: ' + type(1) + ' } & ' + type(2),
      directory: '{ board: HTMLElement; toggle: HTMLButtonElement }',
      sequence: type(0),
      actions: '{ commands?: ' + type(1) + ' } & ' + type(2),
      catalog: '{ items: readonly object[] } & import("./collection.js").CatalogOptions<any> & ({ template?: null; render?: (item: any) => Node | string } | { template: HTMLTemplateElement; render?: (item: any, entry: HTMLElement) => void })',
      favorite: '{ change?: (pressed: boolean, button: HTMLButtonElement) => void }',
      tabs: type(1) + ' & { active?: number }',
      path: type(1) + ' & { change?: (index: number) => void }',
      match: 'Partial<' + type(1) + '>',
      scene: 'Empty',
      picture: 'Empty',
    }[id] || (mod ? type(1) : 'Empty')
  const controller =
    {
      favorite: '{ toggle(): void; destroy(): void }',
      drawer:
        'DialogController & { show: ReturnType<typeof import("../src/showtime/direction.mjs").drawer> }',
      dialog: 'DialogController',
      question: '{ open(): void; destroy(): void }',
    }[id] || (mod ? 'ReturnType<' + helper + '>' : 'undefined')
  return { options, controller }
}
const setupHints = {
  'pr-directory': 'Provide options.board with .pr-anchor links and options.toggle.',
  'pr-pattern': 'Provide options.items, start, screen and message.',
  'pr-place': 'Provide options.items with an image inside each stamp button.',
  'pr-sequence': 'Provide options.items as an array or a function that returns one.',
  'pr-storyboard': 'Provide options.frames, image, caption, play, reset, strip and message.',
  'pr-connected': 'Set options.project to an exported connected project.',
}
module.exports = function buildElements(catalog) {
  const elements = (catalog.elements = {})
  const entry = [
    "import { register } from './src/elements/runtime.mjs'",
    "import { revealCurrent } from './src/elements/reveal.mjs'",
    "import * as api from './src/elements/bindings.mjs'",
  ]
  const auto = [
    ...entry,
    "import { whenReady, onHost } from './src/elements/ready.mjs'",
    "globalThis.Playroom = Object.assign(globalThis.Playroom || {}, { whenReady, onHost })",
  ]
  entry.push("export { whenReady, onHost } from './src/elements/ready.mjs'")
  const names = [],
    tags = [],
    types = [],
    declarations = [],
    exports = []
  // The classic script has a size budget, so it writes shorter calls: one loop for tags
  // that need only a name, and no repeat of a class that matches its tag. The ESM factories
  // keep every literal, which `playroom check` reads in compiled assets.
  const plain = []
  const plainAt = auto.length
  const tagsAndClasses = Object.keys(catalog.classes)
  for (const id of Object.keys(additional)) tagsAndClasses.push('pr-' + id)
  for (const tag of tagsAndClasses.sort()) {
    const id = tag.slice(3)
    const [fallback, cls = ''] = additional[id] || [null, tag]
    const guide = catalog.classes[tag]?.guide || (catalog.guides[id] ? id : fallback)
    const info = catalog.guides[guide]
    const style =
      {
        'scene-dial': 'art.css',
        connected: 'connected.css',
        direction: 'direction.css',
        connect: 'activities.css',
        route: 'activities.css',
        viewport: 'playroom.css',
        sequence: 'playroom.css',
        picker: 'playroom.css',
        grid: 'playroom.css',
        routes: 'playroom.css',
        question: 'playroom.css',
      }[id] ||
      catalog.classes[cls]?.style ||
      info.css.at(-1)
    const [mod, fn = id, bind = fn] = bindings[id] || []
    const name = componentName(id)
    const attrs = ['tone', 'variant', 'manual', 'debug']
    if (native[id]) attrs.push('disabled')
    if (id === 'picture') attrs.push('preview')
    if (id === 'tabs' || id === 'picker') attrs.push('active')
    if (id === 'grid') attrs.push('columns', 'skip-unavailable')
    if (id === 'toast') attrs.push('duration')
    elements[tag] = {
      guide,
      style,
      class: cls,
      native: native[id] || '',
      attributes: attrs,
      ...(bindings[id] ? { binding: bind } : {}),
      ...(descriptions[id] ? { description: descriptions[id] } : {}),
    }
    const literal = JSON.stringify(tag)
    names.push(literal + ': define' + name)
    const classes =
      ({ orb: 'pr-button ', stamp: 'pr-button ', 'light-pad': 'pr-button ', viewer: 'pr-dialog ' }[
        id
      ] || '') + cls
    const args = [literal, JSON.stringify(classes), JSON.stringify(native[id] || '')]
    if (bindings[id]) args.push('api.' + bind)
    // Most display-only elements take exactly their tag name as their class.
    else if (!native[id] && classes === tag) args.length = 1
    // Only the tags that use a hint or the menu scrolling carry it into a bundle.
    if (setupHints[tag]) args.push(JSON.stringify(setupHints[tag]))
    else if (tag === 'pr-nav') args.push('undefined', 'revealCurrent')
    const call = 'register(' + args.join(', ') + ')'
    if (args.length === 1) plain.push(id)
    else {
      if (classes === tag) args[1] = 'undefined'
      auto.push('register(' + args.join(', ') + ')')
    }
    entry.push('export function define' + name + '() { return ' + call + ' }')
    const { options, controller } = signature(id, mod, fn)
    tags.push('    ' + literal + ': PlayroomElement<' + options + ', ' + controller + '> & { readonly localName: ' + literal + ' }')
    types.push('export function define' + name + '(): CustomElementConstructor | undefined')
    const description =
      (elements[tag].description || info.description) +
      ' Load ' +
      style +
      '.' +
      (native[id] ? ' Wrap a native child matching ' + native[id] + '.' : '')
    const className = 'Playroom' + name
    // These elements are registered by factories, not exported class constructors.
    declarations.push({
      kind: 'class',
      name: className,
      tagName: tag,
      description,
      customElement: true,
      superclass: { name: 'HTMLElement' },
      attributes: attrs.map((name) => ({
        name,
        type: {
          text: ['debug', 'disabled', 'manual', 'skip-unavailable'].includes(name)
            ? 'boolean'
            : ['active', 'columns', 'duration'].includes(name)
              ? 'number'
              : 'string',
        },
      })),
      members: [
        { kind: 'method', name: 'refresh' },
        ...['options', 'control', 'controller'].map((name) => ({
          kind: 'field',
          name,
          readonly: name !== 'options',
        })),
      ],
      events: [
        'pr-ready',
        'pr-error',
        ...(choices.includes(id) ? ['pr-change'] : []),
        ...(choices.includes(id) || drawings.includes(id) ? ['pr-update'] : []),
        ...(id === 'picker' ? ['pr-redraw'] : []),
        ...(id === 'picture' ? ['pr-image'] : []),
        ...(id === 'connected' ? ['pr-activate'] : []),
      ].map((name) => ({ name, type: { text: 'CustomEvent' } })),
      cssProperties: Object.keys(catalog.overrides)
        .filter((k) => k.startsWith('--' + tag + '-'))
        .map((name) => ({ name })),
    })
    exports.push({
      kind: 'custom-element-definition',
      name: tag,
      declaration: { name: className, module: 'dist/elements.mjs' },
    })
  }
  auto.splice(plainAt, 0, `for (const name of '${plain.join(' ')}'.split(' ')) register('pr-' + name)`)
  entry.push(
    'const definitions = {' + names.join(',') + '}',
    `export function definePlayroom(...names) {
    for (const name of names.length ? names : Object.keys(definitions)) {
      if (!Object.prototype.hasOwnProperty.call(definitions,name)) throw new TypeError('Unknown Playroom element '+name)
      definitions[name]()
    }
  }`
  )
  for (const format of ['esm', 'iife']) {
    const esm = format === 'esm'
    // The classic script registers all tags immediately. Only ESM needs named factories.
    const contents = (esm ? entry : auto).join('\n')
    buildSync({
      stdin: { contents, resolveDir: process.cwd() },
      // Let the classic script discard helpers unused by any element.
      alias: Object.fromEntries(['playroom','collection','progress'].map(name =>
        ['playroom-theme/' + name, esm ? './' + name + '.mjs' :
          name === 'playroom' ? './src/playroom.mjs' : './src/' + name + '.js'])),
      external: esm ? ['./playroom.mjs','./progress.mjs','./collection.mjs'] : [],
      bundle: true,
      format,
      minify: true,
      target: 'es2020',
      outfile: 'dist/elements.' + (esm ? 'mjs' : 'js'),
    })
  }
  write(
    'custom-elements.json',
    JSON.stringify(
      {
        schemaVersion: '1.0.0',
        modules: [{ kind: 'javascript-module', path: 'dist/elements.mjs', declarations, exports }],
      },
      null,
      2
    ) + '\n'
  )
  // Keep fallback display local to Playroom's own tags. Never reset unrelated components.
  const hosts = Object.keys(elements).join(',')
  write('dist/elements.css', '@layer base{:where(:is(' + hosts + '):not(:defined,[data-pr-host],[hidden])){display:block}}\n')
  writeTypes(catalog, tags, types)
}

function writeTypes(catalog, tags, types) {
  const union = (values) =>
    [...new Set(values)]
      .sort()
      .map((x) => JSON.stringify(x))
      .join(' | ')
  write('dist/types.mjs', 'export {}\n')
  write('dist/react.mjs', 'export {}\n')
  write(
    'dist/types.d.mts',
    `export type Tone = ${union(catalog.tones)}
export type Palette = ${union(catalog.presets)}
export type PlayroomClass = ${union(Object.keys(catalog.classes))}
export type PlayroomProperty = ${union([...catalog.tokens, ...Object.keys(catalog.overrides)])}
export type PlayroomStyle = Partial<Record<PlayroomProperty, string | number>>
`
  )
  write(
    'dist/elements.d.mts',
    `export type { Tone, Palette, PlayroomClass, PlayroomProperty, PlayroomStyle } from './types.mjs'
type Empty = Record<string, never>
interface DialogController { open(): void; close(): void; destroy(): void }
export interface PlayroomElement<Options, Controller> extends HTMLElement {
  options?: Options
  disabled: boolean
  readonly controller: Controller | undefined
  readonly control: HTMLElement | undefined
  refresh(): void
}
export interface PlayroomTags {
${tags.join('\n')}
}
export type PlayroomTag = keyof PlayroomTags
declare global {
  interface HTMLElementTagNameMap extends PlayroomTags {}
  interface HTMLElementEventMap {
    'pr-change': CustomEvent<{ value: unknown; args: unknown[] }>
    'pr-update': CustomEvent<{ value: unknown; args: unknown[] }>
    'pr-link-change': CustomEvent<import('../src/showtime/auto-links.mjs').AutoLinkChange>
    'pr-link-error': CustomEvent<import('../src/showtime/auto-links.mjs').AutoLinkGroup>
    'pr-activate': CustomEvent<{ key: string; layer: import("../src/showtime/connected.mjs").ResolvedControl; context: import("../src/showtime/connected.mjs").ActivationContext }>
    'pr-ready': CustomEvent<{ control: HTMLElement; controller: unknown }>
    'pr-redraw': CustomEvent<{ control: HTMLElement; controller: unknown }>
    'pr-error': CustomEvent<{ error: unknown }>
  }
}
type ControllerOf<H> = H extends { readonly controller: infer C } ? Exclude<C, undefined> : unknown
type Controllers<H extends readonly HTMLElement[]> = { -readonly [K in keyof H]: ControllerOf<H[K]> }
/** Called once with the live controllers in the same order as the input elements. */
export function whenReady<const H extends readonly HTMLElement[]>(hosts: H, callback: (...controllers: Controllers<H>) => void, options?: { signal?: AbortSignal }): () => void
export function whenReady<H extends HTMLElement>(hosts: Iterable<H>, callback: (...controllers: ControllerOf<H>[]) => void, options?: { signal?: AbortSignal }): () => void
type ChangeArgs<H> = H extends { options?: infer O }
  ? NonNullable<O> extends { change?: infer F }
    ? NonNullable<F> extends (...args: infer A) => unknown ? A : unknown[]
    : unknown[]
  : unknown[]
type HostEvent = 'pr-ready' | 'pr-redraw' | 'pr-change' | 'pr-update' | 'pr-error' | 'pr-activate' | 'pr-link-change' | 'pr-link-error'
type Detail<H, E extends HostEvent> = E extends 'pr-ready'
  ? { control: HTMLElement; controller: H extends { readonly controller: infer C } ? C : unknown }
  : E extends 'pr-change' | 'pr-update' ? { value: ChangeArgs<H>[0]; args: ChangeArgs<H> }
  : HTMLElementEventMap[E]['detail']
/** Listen only to this host. Events bubbling from its children are ignored. */
export function onHost<H extends HTMLElement, E extends HostEvent>(host: H, type: E,
  callback: (detail: Detail<H, E>, event: CustomEvent<Detail<H, E>>) => void,
  options?: { signal?: AbortSignal }): () => void
export function definePlayroom(...names: PlayroomTag[]): void
${types.join('\n')}
`
  )
  write(
    'dist/react.d.mts',
    `import type * as React from 'react'
import type { PlayroomTags, Tone, PlayroomStyle } from './elements.mjs'
type Intrinsic = {
  [K in keyof PlayroomTags]: React.DetailedHTMLProps<React.HTMLAttributes<PlayroomTags[K]>, PlayroomTags[K]> & {
    options?: PlayroomTags[K]['options']
    tone?: Tone
    variant?: string
    manual?: boolean
    disabled?: boolean
    debug?: boolean
    active?: number
    columns?: number
    'skip-unavailable'?: boolean
    preview?: string
    duration?: number
    'onpr-ready'?: (event: CustomEvent<{ control: HTMLElement; controller: PlayroomTags[K]['controller'] }>) => void
    'onpr-change'?: (event: CustomEvent<{ value: unknown; args: unknown[] }>) => void
    'onpr-update'?: (event: CustomEvent<{ value: unknown; args: unknown[] }>) => void
    'onpr-error'?: (event: CustomEvent<{ error: unknown }>) => void
    'onpr-image'?: (event: CustomEvent<{state: 'ready' | 'error'; src: string}>) => void
    'onpr-redraw'?: (event: HTMLElementEventMap['pr-redraw']) => void
    'onpr-activate'?: (event: HTMLElementEventMap['pr-activate']) => void
    'onpr-link-change'?: (event: HTMLElementEventMap['pr-link-change']) => void
    'onpr-link-error'?: (event: HTMLElementEventMap['pr-link-error']) => void
  }
}
declare module 'react' {
  interface CSSProperties extends PlayroomStyle {}
  namespace JSX { interface IntrinsicElements extends Intrinsic {} }
}
`
  )
}
