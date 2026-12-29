import { inspect, type InspectorRow } from 'playroom-theme/devtools'
import { autoLinks } from 'playroom-theme/auto-links'
const signal = new AbortController().signal
const links = autoLinks(document, { signal })
const tool = inspect(document, { links, signal, tab: 'Layout', mount: document.body })
const rows: InspectorRow[] = tool.snapshot().Components
tool.show('Theme')
tool.trace('Count', String(rows.length))
tool.hide()
tool.destroy()
