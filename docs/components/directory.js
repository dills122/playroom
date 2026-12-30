// Family membership and counts come from the live guide library. The short lists
// are editorial starting points, shared by desktop and phone visitors.
const guideDirectory = (() => {
  const star = '<img width="36" height="36" src="../../showcase/star.svg" alt="">'
  const scene = (name) =>
    '<img class="landscape" alt="" loading="lazy" src="../../gallery/previews/' + name + '.webp">'
  const families = [
    [
      'button',
      'Collect input',
      ['select', 'choice'],
      '<span class="pr-button">Start</span><span class="pr-button" data-tone="blue">Save</span>',
    ],
    ['scene', 'Guide a visitor', ['nav', 'signpost'], scene('maplewood')],
    [
      'catalog',
      'Build a collection',
      ['favorite', 'filter-bar'],
      '<span class="pr-badge">' + star + ' 12</span><span class="pr-chip">Saved</span>',
    ],
    [
      'collection',
      'Arrange a page',
      ['sidebar', 'fit-screen'],
      '<div class="blocks"><i></i><i></i><i></i><i></i><i></i></div>',
    ],
    ['orb', 'Illustrate a world', ['composition', 'object'], scene('starhopper')],
    [
      'tabs',
      'Organize tools',
      ['command', 'data'],
      '<span class="mini-tabs"><b>Day</b> Night</span>',
    ],
    [
      'card',
      'Frame content',
      ['tile', 'dialog'],
      '<span class="pr-card"><b class="pr-heading">Field notes</b></span>',
    ],
    ['question', 'Make an activity', ['match', 'storyboard'], scene('pixel')],
    [
      'progress',
      'Show progress',
      ['reward', 'notice'],
      '<span class="stars">' + star.repeat(3) + '</span>',
    ],
    [
      'fluid',
      'Direct the artwork',
      ['relative', 'protected-area'],
      '<img class="landscape" src="../../wireframes/thumbs/orbit.webp" loading="lazy" alt="">',
    ],
    ['prose', 'Publish a story', ['picture'], '<b class="letters">Aa</b>'],
  ]
  function render(link) {
    const grid = document.getElementById('families')
    document.getElementById('inventory').textContent =
      Object.keys(library).length + ' guides · ' + families.length + ' families'
    for (const [first, title, next, sketch] of families) {
      const group = library[first].group
      const featured = [first, ...next]
      const rest = Object.keys(library)
        .filter((id) => library[id].group === group && !featured.includes(id))
        .sort((a, b) => library[a].title.localeCompare(library[b].title))
      const block = document.createElement('section')
      block.className = 'family'
      // All drawings are local design samples. Keep illustrative UI out of the tab order.
      const art = document.createElement('a')
      art.className = 'family-art art-' + first
      art.href = link(first)
      art.innerHTML = '<span aria-hidden="true">' + sketch + '</span>'
      const heading = document.createElement('h2')
      heading.textContent = title
      art.append(heading)
      block.append(art)
      function links(ids) {
        const listing = document.createElement('div')
        listing.className = 'family-links'
        for (const id of ids) {
          const a = document.createElement('a')
          a.href = link(id)
          a.textContent = library[id].title
          listing.append(a)
        }
        return listing
      }
      block.append(links(featured))
      if (rest.length) {
        const details = document.createElement('details')
        const summary = document.createElement('summary')
        summary.textContent = rest.length + ' more'
        summary.setAttribute('aria-label', summary.textContent + ' in ' + group)
        details.append(summary, links(rest))
        block.append(details)
      }
      grid.append(block)
    }
  }
  const suggestions = [
    [
      'Setup',
      'Get started',
      '#get-started',
      'get started|getting started|start|install|installation|npm|tailwind|tailwind css|quick start|setup|starter|html|download',
    ],
    ['Index', 'All components', '#', 'components|component|library'],
    [
      'Tool',
      'Layout Lab',
      '../research/layout-lab/index.html',
      'layout|layouts|layout lab|layout engine|playground|editor|canvas|drag and drop|drag|orbit',
    ],
    [
      'Lab',
      'Test motion, placement and page changes',
      '../research/layout-lab/interactions.html',
      'motion|animation|timeline|travel|transition|page transitions|page transition|safeplacement|safe placement|attachment|placement|coordinatemotion|stagger|playroom.safeplacement|playroom.coordinatemotion|playroom.travel|travel.js|motion.js|placement.js|sound|reverse|lab 6|lab 6.0',
    ],
    [
      'Tutorial',
      'Build your first Astro site · Moon Mail',
      '../../starters/moon-mail/index.html',
      'astro|astro tutorial|astro starter|astro setup|moon mail|moonmail|first site|first page|tutorial|from scratch|beginner|binddialogs|data-pr-open|dialog trigger|shared inbox|shared dialog|data-pr-content|onactivate',
    ],
    [
      'Tutorial',
      'Build an interactive map · Bubble Bay',
      '../../starters/bubble-bay/index.html',
      'layout tutorial|layout engine tutorial|interactive map|connected tutorial|astro layout|bubble bay|bubblebay|astro|from scratch|bindscene|data-pr-parameter|data-pr-progress|scene-links|crew log|sceneactions|scene-actions|sceneaction|sceneinteractions|onselect',
    ],
    [
      'Lab',
      'Edit a sign and preview a visit · Cloud Nine',
      '../research/layout-lab/connected.html#cloud-nine',
      'layout lab 6.4|journeys|compare layouts|check export|layout lab 6.3|cloud nine|visitor preview|astro export|link sign|interaction checks',
    ],
    [
      'Example',
      'Count case files and add sound · Lady International',
      '../../adventures/lady-international/index.html',
      'discoveries|onactivate|worlds|sound cues|data-pr-sound|data-pr-cue|data-pr-discovery|lady international',
    ],
    [
      'Starter',
      'Build a radio in Astro',
      '../../starters/astro/index.html',
      'astro|astro tutorial|pinecone|pinecone fm|radio tutorial|astro starter|astro components|connect helpers|how to connect|onchange|clientrouter',
    ],
    [
      'Starter',
      'Load a picture and save progress',
      '../../starters/loading/index.html',
      'skeleton|pr-skeleton|loading|loader|loading state|retry|save progress|progress|saveslot|playroom.saveslot|progress.js|recovery',
    ],
    [
      'Sketches',
      'Wireframes',
      '../../wireframes/index.html#all',
      'wireframe|wireframes|sketch|sketches|layout|layouts|layout engine',
    ],
    [
      'Tool',
      'Edit a wireframe',
      '../research/layout-lab/connected.html',
      'wireframe|wireframes|edit|drag and drop|connected|layout engine',
    ],
    [
      'Tool',
      'Theme Studio',
      '../theme-studio/index.html',
      'dark mode|dark|midnight|theme|themes|palette|palettes|color|colors|colours|font|fonts|typography|background|theme studio',
    ],
    [
      'Workshop',
      'Color tokens',
      '../../showcase/index.html#tokens',
      'token|tokens|color|colors|colours|css variables|theme|theme tokens|design tokens',
    ],
    [
      'Guide',
      'Web Components',
      '../elements/index.html',
      'web components|web component|custom elements|custom element|tags|elements',
    ],
    [
      'Examples',
      'Demo gallery',
      '../../gallery/index.html',
      'gallery|game card|examples|demo|demos|game|games',
    ],
    [
      'Setup',
      'CSS import finder',
      '#get-started?show=finder',
      'import|imports|css|stylesheet|stylesheets|code|class names',
    ],
    [
      'Reference',
      'Classes and tokens',
      '#get-started?show=dictionary',
      'token|tokens|design tokens|utilities|classes|class names|icons|icon',
    ],
  ]
  function search(query) {
    if (!query) return []
    const results = suggestions.filter(([, , , words]) => words.split('|').includes(query))
    if (kit.catalog.elements[query]?.binding) {
      results.push(['Live tag', query, '../elements/index.html#' + query])
    }
    return results
  }
  return { render, search }
})()
