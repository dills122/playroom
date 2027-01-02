import { saveSlot } from 'playroom-theme/progress.js'
import { catalog, collection } from 'playroom-theme/collection.js'

type Game = { title: string; stars: number }
const games = catalog<Game>([], {
  rankBy: 'title',
  plurals: true,
  predicates: { stars: (game, value) => game.stars >= Number(value) },
})
games.replace([{ title: 'Flight', stars: 2 }], { where: { stars: 1 } })[0].title.toUpperCase()
const progress = saveSlot<{ cards: string[]; selected: string | null }>(
  'album',
  { cards: [], selected: null },
  { sets: ['cards'], onStatus: (status) => status.toUpperCase(),
    migrate(stored) {
      if (!stored || typeof stored !== 'object' || !('cards' in stored) ||
          !Array.isArray(stored.cards)) throw Error('Unknown album')
      return { cards: [...new Set<string>(stored.cards)], selected: null }
    },
  },
)
progress.data.selected = 'silver'
const album = collection(['silver'], { owned: progress.data.cards, stale: 'drop' })
const updated: boolean = await album.addAsync('silver')
if (updated && !(await progress.saveAsync()) && progress.status === 'conflict') progress.refresh()
await progress.resetAsync()
// @ts-expect-error A scalar is not an ID set.
saveSlot('bad', { points: 1 }, { sets: ['points'] })
// @ts-expect-error The migration must return synchronously.
saveSlot('bad', { points: 1 }, { migrate: async () => ({ points: 2 }) })
