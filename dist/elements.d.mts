export type { Tone, Palette, PlayroomClass, PlayroomProperty, PlayroomStyle } from './types.mjs'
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
    "pr-actions": PlayroomElement<{ commands?: NonNullable<Parameters<typeof import("../src/showtime/world.mjs").actions>[1]> } & NonNullable<Parameters<typeof import("../src/showtime/world.mjs").actions>[2]>, ReturnType<typeof import("../src/showtime/world.mjs").actions>> & { readonly localName: "pr-actions" }
    "pr-activity": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/activity.mjs").activity>[1]>, ReturnType<typeof import("../src/showtime/activity.mjs").activity>> & { readonly localName: "pr-activity" }
    "pr-adaptive": PlayroomElement<Empty, undefined> & { readonly localName: "pr-adaptive" }
    "pr-adventure": PlayroomElement<Empty, undefined> & { readonly localName: "pr-adventure" }
    "pr-anchor": PlayroomElement<Empty, undefined> & { readonly localName: "pr-anchor" }
    "pr-arch": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").archedTitle>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").archedTitle>> & { readonly localName: "pr-arch" }
    "pr-atlas": PlayroomElement<{ key?: string; change?: NonNullable<Parameters<typeof import("../src/showtime/atlas.mjs").atlas>[2]> }, ReturnType<typeof import("../src/showtime/atlas.mjs").atlas>> & { readonly localName: "pr-atlas" }
    "pr-award": PlayroomElement<Empty, undefined> & { readonly localName: "pr-award" }
    "pr-badge": PlayroomElement<Empty, undefined> & { readonly localName: "pr-badge" }
    "pr-banner": PlayroomElement<Empty, undefined> & { readonly localName: "pr-banner" }
    "pr-binder": PlayroomElement<Empty, undefined> & { readonly localName: "pr-binder" }
    "pr-board": PlayroomElement<Empty, undefined> & { readonly localName: "pr-board" }
    "pr-button": PlayroomElement<Empty, undefined> & { readonly localName: "pr-button" }
    "pr-callout": PlayroomElement<Empty, undefined> & { readonly localName: "pr-callout" }
    "pr-caption": PlayroomElement<Empty, undefined> & { readonly localName: "pr-caption" }
    "pr-card": PlayroomElement<Empty, undefined> & { readonly localName: "pr-card" }
    "pr-card-fan": PlayroomElement<Empty, undefined> & { readonly localName: "pr-card-fan" }
    "pr-catalog": PlayroomElement<{ items: readonly object[] } & import("./collection.js").CatalogOptions<any> & ({ template?: null; render?: (item: any) => Node | string } | { template: HTMLTemplateElement; render?: (item: any, entry: HTMLElement) => void }), ReturnType<typeof import("./collection.js").catalog>> & { readonly localName: "pr-catalog" }
    "pr-center": PlayroomElement<Empty, undefined> & { readonly localName: "pr-center" }
    "pr-character": PlayroomElement<Empty, undefined> & { readonly localName: "pr-character" }
    "pr-chip": PlayroomElement<Empty, undefined> & { readonly localName: "pr-chip" }
    "pr-choice": PlayroomElement<Empty, undefined> & { readonly localName: "pr-choice" }
    "pr-cluster": PlayroomElement<Empty, undefined> & { readonly localName: "pr-cluster" }
    "pr-collectible": PlayroomElement<Empty, undefined> & { readonly localName: "pr-collectible" }
    "pr-collection": PlayroomElement<Empty, undefined> & { readonly localName: "pr-collection" }
    "pr-command": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").commands>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").commands>> & { readonly localName: "pr-command" }
    "pr-composition": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/composition.mjs").composition>[1]>, ReturnType<typeof import("../src/showtime/composition.mjs").composition>> & { readonly localName: "pr-composition" }
    "pr-connect": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").connect>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").connect>> & { readonly localName: "pr-connect" }
    "pr-connected": PlayroomElement<{ project: NonNullable<Parameters<typeof import("../src/showtime/connected.mjs").connected>[1]> } & NonNullable<Parameters<typeof import("../src/showtime/connected.mjs").connected>[2]>, ReturnType<typeof import("../src/showtime/connected.mjs").connected>> & { readonly localName: "pr-connected" }
    "pr-connection": PlayroomElement<Empty, undefined> & { readonly localName: "pr-connection" }
    "pr-console": PlayroomElement<Empty, undefined> & { readonly localName: "pr-console" }
    "pr-container": PlayroomElement<Empty, undefined> & { readonly localName: "pr-container" }
    "pr-controls": PlayroomElement<Empty, undefined> & { readonly localName: "pr-controls" }
    "pr-counter": PlayroomElement<Empty, undefined> & { readonly localName: "pr-counter" }
    "pr-crumbs": PlayroomElement<Empty, undefined> & { readonly localName: "pr-crumbs" }
    "pr-cutout": PlayroomElement<Empty, undefined> & { readonly localName: "pr-cutout" }
    "pr-data": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/table.mjs").sortable>[1]>, ReturnType<typeof import("../src/showtime/table.mjs").sortable>> & { readonly localName: "pr-data" }
    "pr-data-scroll": PlayroomElement<Empty, undefined> & { readonly localName: "pr-data-scroll" }
    "pr-decal": PlayroomElement<Empty, undefined> & { readonly localName: "pr-decal" }
    "pr-depth-scene": PlayroomElement<Empty, undefined> & { readonly localName: "pr-depth-scene" }
    "pr-dial": PlayroomElement<Empty, undefined> & { readonly localName: "pr-dial" }
    "pr-dial-hand": PlayroomElement<Empty, undefined> & { readonly localName: "pr-dial-hand" }
    "pr-dialog": PlayroomElement<Empty, DialogController> & { readonly localName: "pr-dialog" }
    "pr-dialog-actions": PlayroomElement<Empty, undefined> & { readonly localName: "pr-dialog-actions" }
    "pr-dialog-header": PlayroomElement<Empty, undefined> & { readonly localName: "pr-dialog-header" }
    "pr-direction": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").direction>[1]>, ReturnType<typeof import("../src/showtime/direction.mjs").direction>> & { readonly localName: "pr-direction" }
    "pr-directory": PlayroomElement<{ board: HTMLElement; toggle: HTMLButtonElement }, ReturnType<typeof import("../src/showtime/world.mjs").directory>> & { readonly localName: "pr-directory" }
    "pr-display": PlayroomElement<Empty, undefined> & { readonly localName: "pr-display" }
    "pr-drawer": PlayroomElement<Empty, DialogController & { show: ReturnType<typeof import("../src/showtime/direction.mjs").drawer> }> & { readonly localName: "pr-drawer" }
    "pr-error": PlayroomElement<Empty, undefined> & { readonly localName: "pr-error" }
    "pr-favorite": PlayroomElement<{ change?: (pressed: boolean, button: HTMLButtonElement) => void }, { toggle(): void; destroy(): void }> & { readonly localName: "pr-favorite" }
    "pr-feedback": PlayroomElement<Empty, undefined> & { readonly localName: "pr-feedback" }
    "pr-field": PlayroomElement<Empty, undefined> & { readonly localName: "pr-field" }
    "pr-filter-bar": PlayroomElement<Empty, undefined> & { readonly localName: "pr-filter-bar" }
    "pr-fit-screen": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").fitScreen>[1]>, ReturnType<typeof import("../src/showtime/direction.mjs").fitScreen>> & { readonly localName: "pr-fit-screen" }
    "pr-frame": PlayroomElement<Empty, undefined> & { readonly localName: "pr-frame" }
    "pr-grid": PlayroomElement<{ columns?: number; skipUnavailable?: boolean }, ReturnType<typeof import("./playroom.js").grid>> & { readonly localName: "pr-grid" }
    "pr-grille": PlayroomElement<Empty, undefined> & { readonly localName: "pr-grille" }
    "pr-guide": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/guide.mjs").guide>[1]>, ReturnType<typeof import("../src/showtime/guide.mjs").guide>> & { readonly localName: "pr-guide" }
    "pr-heading": PlayroomElement<Empty, undefined> & { readonly localName: "pr-heading" }
    "pr-hotspot": PlayroomElement<Empty, undefined> & { readonly localName: "pr-hotspot" }
    "pr-illustration": PlayroomElement<Empty, undefined> & { readonly localName: "pr-illustration" }
    "pr-input": PlayroomElement<Empty, undefined> & { readonly localName: "pr-input" }
    "pr-inspector": PlayroomElement<NonNullable<Parameters<typeof import("./collection.js").inspector>[1]>, ReturnType<typeof import("./collection.js").inspector>> & { readonly localName: "pr-inspector" }
    "pr-label": PlayroomElement<Empty, undefined> & { readonly localName: "pr-label" }
    "pr-led": PlayroomElement<Empty, undefined> & { readonly localName: "pr-led" }
    "pr-light-pad": PlayroomElement<Empty, undefined> & { readonly localName: "pr-light-pad" }
    "pr-list-item": PlayroomElement<Empty, undefined> & { readonly localName: "pr-list-item" }
    "pr-marker": PlayroomElement<Empty, undefined> & { readonly localName: "pr-marker" }
    "pr-marquee": PlayroomElement<Empty, undefined> & { readonly localName: "pr-marquee" }
    "pr-marquee-light": PlayroomElement<Empty, undefined> & { readonly localName: "pr-marquee-light" }
    "pr-match": PlayroomElement<Partial<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").match>[1]>>, ReturnType<typeof import("../src/showtime/world.mjs").match>> & { readonly localName: "pr-match" }
    "pr-message-strip": PlayroomElement<Empty, undefined> & { readonly localName: "pr-message-strip" }
    "pr-meter": PlayroomElement<Empty, undefined> & { readonly localName: "pr-meter" }
    "pr-movable": PlayroomElement<{ handle?: NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").movable>[1]> }, ReturnType<typeof import("../src/showtime/direction.mjs").movable>> & { readonly localName: "pr-movable" }
    "pr-nav": PlayroomElement<Empty, undefined> & { readonly localName: "pr-nav" }
    "pr-nested": PlayroomElement<Empty, undefined> & { readonly localName: "pr-nested" }
    "pr-notice": PlayroomElement<Empty, undefined> & { readonly localName: "pr-notice" }
    "pr-object": PlayroomElement<Empty, undefined> & { readonly localName: "pr-object" }
    "pr-orb": PlayroomElement<Empty, undefined> & { readonly localName: "pr-orb" }
    "pr-overlay": PlayroomElement<Empty, undefined> & { readonly localName: "pr-overlay" }
    "pr-pager": PlayroomElement<Empty, undefined> & { readonly localName: "pr-pager" }
    "pr-pages": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").turnPage>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").turnPage>> & { readonly localName: "pr-pages" }
    "pr-pagination": PlayroomElement<Empty, undefined> & { readonly localName: "pr-pagination" }
    "pr-panel": PlayroomElement<Empty, undefined> & { readonly localName: "pr-panel" }
    "pr-path": PlayroomElement<NonNullable<Parameters<typeof import("./progress.js").path>[1]> & { change?: (index: number) => void }, ReturnType<typeof import("./progress.js").path>> & { readonly localName: "pr-path" }
    "pr-pattern": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").pattern>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").pattern>> & { readonly localName: "pr-pattern" }
    "pr-picker": PlayroomElement<{ active?: number; change?: NonNullable<Parameters<typeof import("./playroom.js").picker>[2]> }, ReturnType<typeof import("./playroom.js").picker>> & { readonly localName: "pr-picker" }
    "pr-picture": PlayroomElement<Empty, ReturnType<typeof import("../src/elements/picture.mjs").picture>> & { readonly localName: "pr-picture" }
    "pr-picture-card": PlayroomElement<Empty, undefined> & { readonly localName: "pr-picture-card" }
    "pr-place": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").place>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").place>> & { readonly localName: "pr-place" }
    "pr-plane": PlayroomElement<Empty, undefined> & { readonly localName: "pr-plane" }
    "pr-preview-card": PlayroomElement<Empty, undefined> & { readonly localName: "pr-preview-card" }
    "pr-print-sheet": PlayroomElement<Empty, undefined> & { readonly localName: "pr-print-sheet" }
    "pr-profile": PlayroomElement<Empty, undefined> & { readonly localName: "pr-profile" }
    "pr-progress": PlayroomElement<Empty, undefined> & { readonly localName: "pr-progress" }
    "pr-properties": PlayroomElement<Empty, undefined> & { readonly localName: "pr-properties" }
    "pr-prose": PlayroomElement<Empty, undefined> & { readonly localName: "pr-prose" }
    "pr-question": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/question.mjs").question>[1]>, { open(): void; destroy(): void }> & { readonly localName: "pr-question" }
    "pr-radio": PlayroomElement<Empty, undefined> & { readonly localName: "pr-radio" }
    "pr-range": PlayroomElement<Empty, undefined> & { readonly localName: "pr-range" }
    "pr-readout": PlayroomElement<Empty, undefined> & { readonly localName: "pr-readout" }
    "pr-reserve": PlayroomElement<Empty, undefined> & { readonly localName: "pr-reserve" }
    "pr-result": PlayroomElement<Empty, undefined> & { readonly localName: "pr-result" }
    "pr-reward": PlayroomElement<Empty, undefined> & { readonly localName: "pr-reward" }
    "pr-ribbon": PlayroomElement<Empty, undefined> & { readonly localName: "pr-ribbon" }
    "pr-route": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").route>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").route>> & { readonly localName: "pr-route" }
    "pr-routes": PlayroomElement<NonNullable<Parameters<typeof import("./progress.js").pages>[1]>, ReturnType<typeof import("./progress.js").pages>> & { readonly localName: "pr-routes" }
    "pr-ruler": PlayroomElement<Empty, undefined> & { readonly localName: "pr-ruler" }
    "pr-scene": PlayroomElement<Empty, ReturnType<typeof import("./playroom.js").scene>> & { readonly localName: "pr-scene" }
    "pr-scene-dial": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").sceneDial>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").sceneDial>> & { readonly localName: "pr-scene-dial" }
    "pr-scoreboard": PlayroomElement<Empty, undefined> & { readonly localName: "pr-scoreboard" }
    "pr-screen": PlayroomElement<Empty, undefined> & { readonly localName: "pr-screen" }
    "pr-section-title": PlayroomElement<Empty, undefined> & { readonly localName: "pr-section-title" }
    "pr-select": PlayroomElement<Empty, undefined> & { readonly localName: "pr-select" }
    "pr-sequence": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/sequence.mjs").sequence>[0]>, ReturnType<typeof import("../src/showtime/sequence.mjs").sequence>> & { readonly localName: "pr-sequence" }
    "pr-sidebar": PlayroomElement<Empty, undefined> & { readonly localName: "pr-sidebar" }
    "pr-sign": PlayroomElement<Empty, undefined> & { readonly localName: "pr-sign" }
    "pr-signpost": PlayroomElement<Empty, undefined> & { readonly localName: "pr-signpost" }
    "pr-skeleton": PlayroomElement<Empty, undefined> & { readonly localName: "pr-skeleton" }
    "pr-slice": PlayroomElement<Empty, undefined> & { readonly localName: "pr-slice" }
    "pr-slot": PlayroomElement<Empty, undefined> & { readonly localName: "pr-slot" }
    "pr-speech": PlayroomElement<Empty, undefined> & { readonly localName: "pr-speech" }
    "pr-split": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").splitPane>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").splitPane>> & { readonly localName: "pr-split" }
    "pr-spotlight": PlayroomElement<Empty, undefined> & { readonly localName: "pr-spotlight" }
    "pr-spotlight-title": PlayroomElement<Empty, undefined> & { readonly localName: "pr-spotlight-title" }
    "pr-stack": PlayroomElement<Empty, undefined> & { readonly localName: "pr-stack" }
    "pr-stage": PlayroomElement<Empty, undefined> & { readonly localName: "pr-stage" }
    "pr-stage-title": PlayroomElement<Empty, undefined> & { readonly localName: "pr-stage-title" }
    "pr-stamp": PlayroomElement<Empty, undefined> & { readonly localName: "pr-stamp" }
    "pr-start": PlayroomElement<Empty, undefined> & { readonly localName: "pr-start" }
    "pr-stat": PlayroomElement<Empty, undefined> & { readonly localName: "pr-stat" }
    "pr-storyboard": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").storyboard>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").storyboard>> & { readonly localName: "pr-storyboard" }
    "pr-storybook": PlayroomElement<Empty, undefined> & { readonly localName: "pr-storybook" }
    "pr-swatch": PlayroomElement<Empty, undefined> & { readonly localName: "pr-swatch" }
    "pr-tabs": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").tabs>[1]> & { active?: number }, ReturnType<typeof import("../src/showtime/studio.mjs").tabs>> & { readonly localName: "pr-tabs" }
    "pr-thread": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").thread>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").thread>> & { readonly localName: "pr-thread" }
    "pr-ticket": PlayroomElement<Empty, undefined> & { readonly localName: "pr-ticket" }
    "pr-tile": PlayroomElement<Empty, undefined> & { readonly localName: "pr-tile" }
    "pr-toast": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").toastQueue>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").toastQueue>> & { readonly localName: "pr-toast" }
    "pr-tool-button": PlayroomElement<Empty, undefined> & { readonly localName: "pr-tool-button" }
    "pr-toolbar": PlayroomElement<Empty, undefined> & { readonly localName: "pr-toolbar" }
    "pr-toolbox": PlayroomElement<Empty, undefined> & { readonly localName: "pr-toolbox" }
    "pr-viewer": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/viewer.mjs").viewer>[1]>, ReturnType<typeof import("../src/showtime/viewer.mjs").viewer>> & { readonly localName: "pr-viewer" }
    "pr-viewport": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/viewport.mjs").viewport>[1]>, ReturnType<typeof import("../src/showtime/viewport.mjs").viewport>> & { readonly localName: "pr-viewport" }
    "pr-window": PlayroomElement<Empty, undefined> & { readonly localName: "pr-window" }
    "pr-window-body": PlayroomElement<Empty, undefined> & { readonly localName: "pr-window-body" }
    "pr-window-title": PlayroomElement<Empty, undefined> & { readonly localName: "pr-window-title" }
    "pr-workspace": PlayroomElement<Empty, undefined> & { readonly localName: "pr-workspace" }
    "pr-world": PlayroomElement<Empty, undefined> & { readonly localName: "pr-world" }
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
export function defineActions(): CustomElementConstructor | undefined
export function defineActivity(): CustomElementConstructor | undefined
export function defineAdaptive(): CustomElementConstructor | undefined
export function defineAdventure(): CustomElementConstructor | undefined
export function defineAnchor(): CustomElementConstructor | undefined
export function defineArch(): CustomElementConstructor | undefined
export function defineAtlas(): CustomElementConstructor | undefined
export function defineAward(): CustomElementConstructor | undefined
export function defineBadge(): CustomElementConstructor | undefined
export function defineBanner(): CustomElementConstructor | undefined
export function defineBinder(): CustomElementConstructor | undefined
export function defineBoard(): CustomElementConstructor | undefined
export function defineButton(): CustomElementConstructor | undefined
export function defineCallout(): CustomElementConstructor | undefined
export function defineCaption(): CustomElementConstructor | undefined
export function defineCard(): CustomElementConstructor | undefined
export function defineCardFan(): CustomElementConstructor | undefined
export function defineCatalog(): CustomElementConstructor | undefined
export function defineCenter(): CustomElementConstructor | undefined
export function defineCharacter(): CustomElementConstructor | undefined
export function defineChip(): CustomElementConstructor | undefined
export function defineChoice(): CustomElementConstructor | undefined
export function defineCluster(): CustomElementConstructor | undefined
export function defineCollectible(): CustomElementConstructor | undefined
export function defineCollection(): CustomElementConstructor | undefined
export function defineCommand(): CustomElementConstructor | undefined
export function defineComposition(): CustomElementConstructor | undefined
export function defineConnect(): CustomElementConstructor | undefined
export function defineConnected(): CustomElementConstructor | undefined
export function defineConnection(): CustomElementConstructor | undefined
export function defineConsole(): CustomElementConstructor | undefined
export function defineContainer(): CustomElementConstructor | undefined
export function defineControls(): CustomElementConstructor | undefined
export function defineCounter(): CustomElementConstructor | undefined
export function defineCrumbs(): CustomElementConstructor | undefined
export function defineCutout(): CustomElementConstructor | undefined
export function defineData(): CustomElementConstructor | undefined
export function defineDataScroll(): CustomElementConstructor | undefined
export function defineDecal(): CustomElementConstructor | undefined
export function defineDepthScene(): CustomElementConstructor | undefined
export function defineDial(): CustomElementConstructor | undefined
export function defineDialHand(): CustomElementConstructor | undefined
export function defineDialog(): CustomElementConstructor | undefined
export function defineDialogActions(): CustomElementConstructor | undefined
export function defineDialogHeader(): CustomElementConstructor | undefined
export function defineDirection(): CustomElementConstructor | undefined
export function defineDirectory(): CustomElementConstructor | undefined
export function defineDisplay(): CustomElementConstructor | undefined
export function defineDrawer(): CustomElementConstructor | undefined
export function defineError(): CustomElementConstructor | undefined
export function defineFavorite(): CustomElementConstructor | undefined
export function defineFeedback(): CustomElementConstructor | undefined
export function defineField(): CustomElementConstructor | undefined
export function defineFilterBar(): CustomElementConstructor | undefined
export function defineFitScreen(): CustomElementConstructor | undefined
export function defineFrame(): CustomElementConstructor | undefined
export function defineGrid(): CustomElementConstructor | undefined
export function defineGrille(): CustomElementConstructor | undefined
export function defineGuide(): CustomElementConstructor | undefined
export function defineHeading(): CustomElementConstructor | undefined
export function defineHotspot(): CustomElementConstructor | undefined
export function defineIllustration(): CustomElementConstructor | undefined
export function defineInput(): CustomElementConstructor | undefined
export function defineInspector(): CustomElementConstructor | undefined
export function defineLabel(): CustomElementConstructor | undefined
export function defineLed(): CustomElementConstructor | undefined
export function defineLightPad(): CustomElementConstructor | undefined
export function defineListItem(): CustomElementConstructor | undefined
export function defineMarker(): CustomElementConstructor | undefined
export function defineMarquee(): CustomElementConstructor | undefined
export function defineMarqueeLight(): CustomElementConstructor | undefined
export function defineMatch(): CustomElementConstructor | undefined
export function defineMessageStrip(): CustomElementConstructor | undefined
export function defineMeter(): CustomElementConstructor | undefined
export function defineMovable(): CustomElementConstructor | undefined
export function defineNav(): CustomElementConstructor | undefined
export function defineNested(): CustomElementConstructor | undefined
export function defineNotice(): CustomElementConstructor | undefined
export function defineObject(): CustomElementConstructor | undefined
export function defineOrb(): CustomElementConstructor | undefined
export function defineOverlay(): CustomElementConstructor | undefined
export function definePager(): CustomElementConstructor | undefined
export function definePages(): CustomElementConstructor | undefined
export function definePagination(): CustomElementConstructor | undefined
export function definePanel(): CustomElementConstructor | undefined
export function definePath(): CustomElementConstructor | undefined
export function definePattern(): CustomElementConstructor | undefined
export function definePicker(): CustomElementConstructor | undefined
export function definePicture(): CustomElementConstructor | undefined
export function definePictureCard(): CustomElementConstructor | undefined
export function definePlace(): CustomElementConstructor | undefined
export function definePlane(): CustomElementConstructor | undefined
export function definePreviewCard(): CustomElementConstructor | undefined
export function definePrintSheet(): CustomElementConstructor | undefined
export function defineProfile(): CustomElementConstructor | undefined
export function defineProgress(): CustomElementConstructor | undefined
export function defineProperties(): CustomElementConstructor | undefined
export function defineProse(): CustomElementConstructor | undefined
export function defineQuestion(): CustomElementConstructor | undefined
export function defineRadio(): CustomElementConstructor | undefined
export function defineRange(): CustomElementConstructor | undefined
export function defineReadout(): CustomElementConstructor | undefined
export function defineReserve(): CustomElementConstructor | undefined
export function defineResult(): CustomElementConstructor | undefined
export function defineReward(): CustomElementConstructor | undefined
export function defineRibbon(): CustomElementConstructor | undefined
export function defineRoute(): CustomElementConstructor | undefined
export function defineRoutes(): CustomElementConstructor | undefined
export function defineRuler(): CustomElementConstructor | undefined
export function defineScene(): CustomElementConstructor | undefined
export function defineSceneDial(): CustomElementConstructor | undefined
export function defineScoreboard(): CustomElementConstructor | undefined
export function defineScreen(): CustomElementConstructor | undefined
export function defineSectionTitle(): CustomElementConstructor | undefined
export function defineSelect(): CustomElementConstructor | undefined
export function defineSequence(): CustomElementConstructor | undefined
export function defineSidebar(): CustomElementConstructor | undefined
export function defineSign(): CustomElementConstructor | undefined
export function defineSignpost(): CustomElementConstructor | undefined
export function defineSkeleton(): CustomElementConstructor | undefined
export function defineSlice(): CustomElementConstructor | undefined
export function defineSlot(): CustomElementConstructor | undefined
export function defineSpeech(): CustomElementConstructor | undefined
export function defineSplit(): CustomElementConstructor | undefined
export function defineSpotlight(): CustomElementConstructor | undefined
export function defineSpotlightTitle(): CustomElementConstructor | undefined
export function defineStack(): CustomElementConstructor | undefined
export function defineStage(): CustomElementConstructor | undefined
export function defineStageTitle(): CustomElementConstructor | undefined
export function defineStamp(): CustomElementConstructor | undefined
export function defineStart(): CustomElementConstructor | undefined
export function defineStat(): CustomElementConstructor | undefined
export function defineStoryboard(): CustomElementConstructor | undefined
export function defineStorybook(): CustomElementConstructor | undefined
export function defineSwatch(): CustomElementConstructor | undefined
export function defineTabs(): CustomElementConstructor | undefined
export function defineThread(): CustomElementConstructor | undefined
export function defineTicket(): CustomElementConstructor | undefined
export function defineTile(): CustomElementConstructor | undefined
export function defineToast(): CustomElementConstructor | undefined
export function defineToolButton(): CustomElementConstructor | undefined
export function defineToolbar(): CustomElementConstructor | undefined
export function defineToolbox(): CustomElementConstructor | undefined
export function defineViewer(): CustomElementConstructor | undefined
export function defineViewport(): CustomElementConstructor | undefined
export function defineWindow(): CustomElementConstructor | undefined
export function defineWindowBody(): CustomElementConstructor | undefined
export function defineWindowTitle(): CustomElementConstructor | undefined
export function defineWorkspace(): CustomElementConstructor | undefined
export function defineWorld(): CustomElementConstructor | undefined
