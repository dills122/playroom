import { catalog } from 'playroom-theme/collection'
import 'playroom-theme/elements'

const items = [{ id: 1, title: 'Fox', tags: ['woodland'], url: 'fox.html' }]
const searchFields = ['title', 'tags'] as const
const options = {
  searchFields,
  search: document.createElement('input'),
  restoreOnShow: true,
}
const shelf = catalog(items, options)
const url: string = shelf.update({ query: 'fox' })[0].url
const host = document.createElement('pr-catalog')
host.options = { ...options, items, render: (item: typeof items[number]) => item.title }
// @ts-expect-error Only keys from the original row can be searched.
catalog(items, { searchFields: ['missing'] })
// @ts-expect-error Restoring fields is a boolean option.
catalog(items, { restoreOnShow: 'on' })
