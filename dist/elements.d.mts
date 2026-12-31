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
    "pr-actions": PlayroomElement<{ commands?: NonNullable<Parameters<typeof import("../src/showtime/world.mjs").actions>[1]> } & NonNullable<Parameters<typeof import("../src/showtime/world.mjs").actions>[2]>, ReturnType<typeof import("../src/showtime/world.mjs").actions>>
    "pr-activity": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/activity.mjs").activity>[1]>, ReturnType<typeof import("../src/showtime/activity.mjs").activity>>
    "pr-adaptive": PlayroomElement<Empty, undefined>
    "pr-adventure": PlayroomElement<Empty, undefined>
    "pr-anchor": PlayroomElement<Empty, undefined>
    "pr-arch": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").archedTitle>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").archedTitle>>
    "pr-atlas": PlayroomElement<{ key?: string; change?: NonNullable<Parameters<typeof import("../src/showtime/atlas.mjs").atlas>[2]> }, ReturnType<typeof import("../src/showtime/atlas.mjs").atlas>>
    "pr-award": PlayroomElement<Empty, undefined>
    "pr-badge": PlayroomElement<Empty, undefined>
    "pr-banner": PlayroomElement<Empty, undefined>
    "pr-binder": PlayroomElement<Empty, undefined>
    "pr-board": PlayroomElement<Empty, undefined>
    "pr-button": PlayroomElement<Empty, undefined>
    "pr-callout": PlayroomElement<Empty, undefined>
    "pr-caption": PlayroomElement<Empty, undefined>
    "pr-card": PlayroomElement<Empty, undefined>
    "pr-card-fan": PlayroomElement<Empty, undefined>
    "pr-catalog": PlayroomElement<{ items: readonly object[] } & import("./collection.js").CatalogOptions<any> & ({ template?: null; render?: (item: any) => Node | string } | { template: HTMLTemplateElement; render?: (item: any, entry: HTMLElement) => void }), ReturnType<typeof import("./collection.js").catalog>>
    "pr-center": PlayroomElement<Empty, undefined>
    "pr-character": PlayroomElement<Empty, undefined>
    "pr-chip": PlayroomElement<Empty, undefined>
    "pr-choice": PlayroomElement<Empty, undefined>
    "pr-cluster": PlayroomElement<Empty, undefined>
    "pr-collectible": PlayroomElement<Empty, undefined>
    "pr-collection": PlayroomElement<Empty, undefined>
    "pr-command": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").commands>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").commands>>
    "pr-composition": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/composition.mjs").composition>[1]>, ReturnType<typeof import("../src/showtime/composition.mjs").composition>>
    "pr-connect": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").connect>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").connect>>
    "pr-connected": PlayroomElement<{ project: NonNullable<Parameters<typeof import("../src/showtime/connected.mjs").connected>[1]> } & NonNullable<Parameters<typeof import("../src/showtime/connected.mjs").connected>[2]>, ReturnType<typeof import("../src/showtime/connected.mjs").connected>>
    "pr-connection": PlayroomElement<Empty, undefined>
    "pr-console": PlayroomElement<Empty, undefined>
    "pr-container": PlayroomElement<Empty, undefined>
    "pr-controls": PlayroomElement<Empty, undefined>
    "pr-counter": PlayroomElement<Empty, undefined>
    "pr-crumbs": PlayroomElement<Empty, undefined>
    "pr-cutout": PlayroomElement<Empty, undefined>
    "pr-data": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/table.mjs").sortable>[1]>, ReturnType<typeof import("../src/showtime/table.mjs").sortable>>
    "pr-data-scroll": PlayroomElement<Empty, undefined>
    "pr-decal": PlayroomElement<Empty, undefined>
    "pr-depth-scene": PlayroomElement<Empty, undefined>
    "pr-dial": PlayroomElement<Empty, undefined>
    "pr-dial-hand": PlayroomElement<Empty, undefined>
    "pr-dialog": PlayroomElement<Empty, DialogController>
    "pr-dialog-actions": PlayroomElement<Empty, undefined>
    "pr-dialog-header": PlayroomElement<Empty, undefined>
    "pr-direction": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").direction>[1]>, ReturnType<typeof import("../src/showtime/direction.mjs").direction>>
    "pr-directory": PlayroomElement<{ board: HTMLElement; toggle: HTMLButtonElement }, ReturnType<typeof import("../src/showtime/world.mjs").directory>>
    "pr-display": PlayroomElement<Empty, undefined>
    "pr-drawer": PlayroomElement<Empty, DialogController & { show: ReturnType<typeof import("../src/showtime/direction.mjs").drawer> }>
    "pr-error": PlayroomElement<Empty, undefined>
    "pr-favorite": PlayroomElement<{ change?: (pressed: boolean, button: HTMLButtonElement) => void }, { toggle(): void; destroy(): void }>
    "pr-feedback": PlayroomElement<Empty, undefined>
    "pr-field": PlayroomElement<Empty, undefined>
    "pr-filter-bar": PlayroomElement<Empty, undefined>
    "pr-fit-screen": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").fitScreen>[1]>, ReturnType<typeof import("../src/showtime/direction.mjs").fitScreen>>
    "pr-frame": PlayroomElement<Empty, undefined>
    "pr-grid": PlayroomElement<{ columns?: number }, ReturnType<typeof import("./playroom.js").grid>>
    "pr-grille": PlayroomElement<Empty, undefined>
    "pr-guide": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/guide.mjs").guide>[1]>, ReturnType<typeof import("../src/showtime/guide.mjs").guide>>
    "pr-heading": PlayroomElement<Empty, undefined>
    "pr-hotspot": PlayroomElement<Empty, undefined>
    "pr-illustration": PlayroomElement<Empty, undefined>
    "pr-input": PlayroomElement<Empty, undefined>
    "pr-inspector": PlayroomElement<NonNullable<Parameters<typeof import("./collection.js").inspector>[1]>, ReturnType<typeof import("./collection.js").inspector>>
    "pr-label": PlayroomElement<Empty, undefined>
    "pr-led": PlayroomElement<Empty, undefined>
    "pr-light-pad": PlayroomElement<Empty, undefined>
    "pr-list-item": PlayroomElement<Empty, undefined>
    "pr-marker": PlayroomElement<Empty, undefined>
    "pr-marquee": PlayroomElement<Empty, undefined>
    "pr-marquee-light": PlayroomElement<Empty, undefined>
    "pr-match": PlayroomElement<Partial<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").match>[1]>>, ReturnType<typeof import("../src/showtime/world.mjs").match>>
    "pr-message-strip": PlayroomElement<Empty, undefined>
    "pr-meter": PlayroomElement<Empty, undefined>
    "pr-movable": PlayroomElement<{ handle?: NonNullable<Parameters<typeof import("../src/showtime/direction.mjs").movable>[1]> }, ReturnType<typeof import("../src/showtime/direction.mjs").movable>>
    "pr-nav": PlayroomElement<Empty, undefined>
    "pr-nested": PlayroomElement<Empty, undefined>
    "pr-notice": PlayroomElement<Empty, undefined>
    "pr-object": PlayroomElement<Empty, undefined>
    "pr-orb": PlayroomElement<Empty, undefined>
    "pr-overlay": PlayroomElement<Empty, undefined>
    "pr-pager": PlayroomElement<Empty, undefined>
    "pr-pages": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").turnPage>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").turnPage>>
    "pr-pagination": PlayroomElement<Empty, undefined>
    "pr-panel": PlayroomElement<Empty, undefined>
    "pr-path": PlayroomElement<NonNullable<Parameters<typeof import("./progress.js").path>[1]>, ReturnType<typeof import("./progress.js").path>>
    "pr-pattern": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").pattern>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").pattern>>
    "pr-picker": PlayroomElement<{ active?: number; change?: NonNullable<Parameters<typeof import("./playroom.js").picker>[2]> }, ReturnType<typeof import("./playroom.js").picker>>
    "pr-picture": PlayroomElement<Empty, ReturnType<typeof import("../src/elements/picture.mjs").picture>>
    "pr-picture-card": PlayroomElement<Empty, undefined>
    "pr-place": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").place>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").place>>
    "pr-plane": PlayroomElement<Empty, undefined>
    "pr-preview-card": PlayroomElement<Empty, undefined>
    "pr-print-sheet": PlayroomElement<Empty, undefined>
    "pr-profile": PlayroomElement<Empty, undefined>
    "pr-progress": PlayroomElement<Empty, undefined>
    "pr-properties": PlayroomElement<Empty, undefined>
    "pr-prose": PlayroomElement<Empty, undefined>
    "pr-question": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/question.mjs").question>[1]>, { open(): void; destroy(): void }>
    "pr-radio": PlayroomElement<Empty, undefined>
    "pr-range": PlayroomElement<Empty, undefined>
    "pr-readout": PlayroomElement<Empty, undefined>
    "pr-reserve": PlayroomElement<Empty, undefined>
    "pr-result": PlayroomElement<Empty, undefined>
    "pr-reward": PlayroomElement<Empty, undefined>
    "pr-ribbon": PlayroomElement<Empty, undefined>
    "pr-route": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").route>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").route>>
    "pr-routes": PlayroomElement<NonNullable<Parameters<typeof import("./progress.js").pages>[1]>, ReturnType<typeof import("./progress.js").pages>>
    "pr-ruler": PlayroomElement<Empty, undefined>
    "pr-scene": PlayroomElement<Empty, ReturnType<typeof import("./playroom.js").scene>>
    "pr-scene-dial": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").sceneDial>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").sceneDial>>
    "pr-scoreboard": PlayroomElement<Empty, undefined>
    "pr-screen": PlayroomElement<Empty, undefined>
    "pr-section-title": PlayroomElement<Empty, undefined>
    "pr-select": PlayroomElement<Empty, undefined>
    "pr-sequence": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/sequence.mjs").sequence>[0]>, ReturnType<typeof import("../src/showtime/sequence.mjs").sequence>>
    "pr-sidebar": PlayroomElement<Empty, undefined>
    "pr-sign": PlayroomElement<Empty, undefined>
    "pr-signpost": PlayroomElement<Empty, undefined>
    "pr-skeleton": PlayroomElement<Empty, undefined>
    "pr-slice": PlayroomElement<Empty, undefined>
    "pr-slot": PlayroomElement<Empty, undefined>
    "pr-speech": PlayroomElement<Empty, undefined>
    "pr-split": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").splitPane>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").splitPane>>
    "pr-spotlight": PlayroomElement<Empty, undefined>
    "pr-spotlight-title": PlayroomElement<Empty, undefined>
    "pr-stack": PlayroomElement<Empty, undefined>
    "pr-stage": PlayroomElement<Empty, undefined>
    "pr-stage-title": PlayroomElement<Empty, undefined>
    "pr-stamp": PlayroomElement<Empty, undefined>
    "pr-start": PlayroomElement<Empty, undefined>
    "pr-stat": PlayroomElement<Empty, undefined>
    "pr-storyboard": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/world.mjs").storyboard>[1]>, ReturnType<typeof import("../src/showtime/world.mjs").storyboard>>
    "pr-storybook": PlayroomElement<Empty, undefined>
    "pr-swatch": PlayroomElement<Empty, undefined>
    "pr-tabs": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").tabs>[1]> & { active?: number }, ReturnType<typeof import("../src/showtime/studio.mjs").tabs>>
    "pr-thread": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/art.mjs").thread>[1]>, ReturnType<typeof import("../src/showtime/art.mjs").thread>>
    "pr-ticket": PlayroomElement<Empty, undefined>
    "pr-tile": PlayroomElement<Empty, undefined>
    "pr-toast": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/studio.mjs").toastQueue>[1]>, ReturnType<typeof import("../src/showtime/studio.mjs").toastQueue>>
    "pr-tool-button": PlayroomElement<Empty, undefined>
    "pr-toolbar": PlayroomElement<Empty, undefined>
    "pr-toolbox": PlayroomElement<Empty, undefined>
    "pr-viewer": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/viewer.mjs").viewer>[1]>, ReturnType<typeof import("../src/showtime/viewer.mjs").viewer>>
    "pr-viewport": PlayroomElement<NonNullable<Parameters<typeof import("../src/showtime/viewport.mjs").viewport>[1]>, ReturnType<typeof import("../src/showtime/viewport.mjs").viewport>>
    "pr-window": PlayroomElement<Empty, undefined>
    "pr-window-body": PlayroomElement<Empty, undefined>
    "pr-window-title": PlayroomElement<Empty, undefined>
    "pr-workspace": PlayroomElement<Empty, undefined>
    "pr-world": PlayroomElement<Empty, undefined>
}
export type PlayroomTag = keyof PlayroomTags
declare global {
  interface HTMLElementTagNameMap extends PlayroomTags {}
  interface HTMLElementEventMap {
    'pr-change': CustomEvent<{ value: unknown; args: unknown[] }>
    'pr-activate': CustomEvent<{ key: string; layer: import("../src/showtime/connected.mjs").ResolvedControl; context: import("../src/showtime/connected.mjs").ActivationContext }>
    'pr-ready': CustomEvent<{ control: HTMLElement; controller: unknown }>
    'pr-error': CustomEvent<{ error: unknown }>
  }
}
export function whenReady(hosts: Iterable<HTMLElement>, callback: () => void, options?: { signal?: AbortSignal }): () => void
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
