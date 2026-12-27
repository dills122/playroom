import type * as Artwork from '../src/showtime/art.mjs' with { 'resolution-mode': 'import' }

declare const art: typeof Artwork
export = art
