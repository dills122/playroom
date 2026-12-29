const animals = [
  {id: 'frog', name: 'American bullfrog', group: 'Amphibian', home: 'Lily pond', cue: 'Look for two eyes peeking out of the water.', clue: 'A big round eardrum sits just behind each of my eyes. I can jump from a lily pad and swim away with my long back legs.'},
  {id: 'otter', name: 'River otter', group: 'Mammal', home: 'Muddy bank', cue: 'Check for a smooth slide down the bank.', clue: 'I scoot down muddy slides on my belly. When I dive for fish, my ears and nose close up.'},
  {id: 'turtle', name: 'Painted turtle', group: 'Reptile', home: 'Lily pond', cue: 'Scan the sunny side of a floating log.', clue: 'I carry my own roof. Look closely for red and yellow marks along my skin and the edge of my shell.'},
  {id: 'heron', name: 'Great blue heron', group: 'Bird', home: 'Reed bed', cue: 'Watch for a tall silhouette in the shallows.', clue: 'I can stand still on long legs for ages. When a fish gets close, my folded neck shoots forward like a spring.'},
  {id: 'gator', name: 'American alligator', group: 'Reptile', home: 'Muddy bank', cue: 'Look for a ridged tail trail in the mud.', clue: 'My eyes and nostrils sit high on my head, so I can see and breathe while my big toothy grin stays underwater.'},
  {id: 'dragonfly', name: 'Green darner', group: 'Dragonfly', home: 'Reed bed', cue: 'Look for four clear wings hovering over a reed.', clue: 'I grow up underwater. As an adult I have a bright green chest and four wings that let me fly backwards.'},
  {id: 'duck', name: 'Wood duck', group: 'Bird', home: 'Lily pond', cue: 'Scan the trees above the pond for nest holes.', clue: 'My little ones hatch in a tree hole. They jump to the ground before they can fly and follow me to the water.'},
  {id: 'raccoon', name: 'Raccoon', group: 'Mammal', home: 'Muddy bank', cue: 'Search the mud for tracks like tiny hands.', clue: 'I wear a black mask and a striped tail. My front paws have five long toes for feeling around in the mud.'}
]
const $ = selector => document.querySelector(selector)
const album = Playroom.collection(animals.map(a => a.id), {
  key: 'wigglewater.finds.1', notice: $('#notice')
})
