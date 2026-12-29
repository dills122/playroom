(() => {
  'use strict';

  // The reports can be read in any order. Nothing needs to be unlocked.
  const agents = {
    finn: {
      name: 'Finn', desk: 'Dive Team', species: 'Shark', time: '08:12',
      text: [
        'I searched the Chief’s coffee from top to bottom. Three pink sprinkles, one soggy sugar cube, no doughnut.',
        'There’s a fresh scratch inside the cup. Something long and very sharp went in with his whiskers.'
      ],
      note: 'Please order a smaller submarine.'
    },
    faye: {
      name: 'Faye', desk: 'Field Ops', species: 'Fox', time: '08:18',
      text: [
        'I dusted the door for prints. One pair of flippers went in. The same pair came out.',
        'A pink crumb fell off the Chief as he walked past me. I followed the trail all the way to the copier.'
      ],
      note: 'He made twelve copies of a napkin.'
    },
    flo: {
      name: 'Flo', desk: 'Surveillance', species: 'Owl', time: '08:23',
      text: [
        'I checked the film one frame at a time. At 8:03 the Chief sneezes. Down goes his head. Both tusks hit the plate.',
        'At 8:04 he sits up. His moustache is suddenly lopsided.'
      ],
      note: 'Total blinks during surveillance — zero.'
    },
    buck: {
      name: 'Buck', desk: 'Crime Lab', species: 'Beaver', time: '08:31',
      text: [
        'The dent in the napkin tapers to a point. I made a plaster cast. It fits the Chief’s left tusk perfectly.',
        'I got a spare doughnut from the bakery to see if that would fit, too.'
      ],
      note: 'Requesting another spare doughnut.'
    },
    izzy: {
      name: 'Izzy', desk: 'Wiretap', species: 'Chameleon', time: '08:40',
      text: [
        'Every time the Chief turns his head, I hear a soft THUMP and a sprinkle hits the receiver.',
        'He’s asked me three times why his left ear smells like strawberries.'
      ],
      note: 'I’m on his desk. He still hasn’t seen me.'
    }
  };
  const names = Object.keys(agents);
  const evidence = [
    {
      item: 'Crumbs', art: 'crumbs', alt: 'A trail of crumbs and pink frosting on the floor',
      text: ['A neat little trail of pink icing leads from the break room to the copier. The crumbs are exactly one walrus step apart.'],
      agent: 'faye', note: 'Collected with tweezers. Mostly.'
    },
    {
      item: 'Cup', art: 'cup', alt: 'A coffee cup with a scratch inside and three pink sprinkles',
      text: ['A deep scratch runs down the inside of the Chief’s cup. Three strawberry sprinkles were recovered from the coffee.'],
      agent: 'finn', note: 'Depth at time of dive — two inches.'
    },
    {
      item: 'Dent', art: 'dent', alt: 'A folded paper napkin with a pointed dent in the frosting',
      text: ['One napkin, twelve photocopies. Something smooth and pointed punched straight through the middle of the icing ring.'],
      agent: 'buck', note: 'The copies have no dents. We checked.'
    }
  ];
  const memos = [
    'Please stop faxing sandwiches. The cheese jams.',
    'The invisible ink order arrived. We think.',
    'Do not feed the paper shredder after midnight.',
    'Lost a tail? Please see Izzy. Bring ID.',
    'Friday’s disguise meeting is now a surprise.',
    'The fish tank is not a water cooler. — Finn'
  ];
  const memosPanel = document.querySelector('pr-sequence');
  const next = document.getElementById('next');
  memosPanel.options = { items: memos, next, caption: document.getElementById('memo'), end: 'wrap' };
  memosPanel.addEventListener('pr-ready', () => { next.hidden = false; });

  const dossier = document.querySelector('pr-dialog');
  dossier.addEventListener('pr-ready', () => {
    document.querySelectorAll('footer [data-file]').forEach(button => { button.hidden = false; });
  });
  const dialog = document.getElementById('dossier');
  const paper = document.getElementById('paper');
  const routes = document.getElementById('routes');
  const tab = document.getElementById('tab');

  function sheet({ label, line, title, stamp, body, links }) {
    tab.textContent = label;
    paper.innerHTML = `
      <header>
        <div>
          <div class="ref">${line}</div>
          <h2 tabindex="-1" id="heading">${title}</h2>
        </div>
        <span class="stamp">${stamp}</span>
      </header>
      ${body}`;
    routes.innerHTML = links.map(([key, text], index) => `
      <button data-file="${key}" class="${index === links.length - 1 ? 'pr-button' : 'plain'}">${text}</button>
    `).join('');
  }

  function report(art, alt, caption, paragraphs, note) {
    return `<pr-workspace class="pr-workspace report">
      <figure>
        <img src="${art}.svg" alt="${alt}" width="200" height="200">
        <figcaption>${caption}</figcaption>
      </figure>
      <div class="pr-stack copy">
        ${paragraphs.map(p => '<p>' + p + '</p>').join('')}
        <p class="note">${note}</p>
      </div>
    </pr-workspace>`;
  }

  function desk(key) {
    const a = agents[key];
    const index = names.indexOf(key);
    const next = names[index + 1];
    sheet({
      label: 'Desk 0' + (index + 1), line: 'Case #042 • ' + a.desk + ' • ' + a.time,
      title: 'Agent ' + a.name, stamp: 'Field report',
      body: report(key, a.name + ' the ' + a.species.toLowerCase(), a.species + ' · Ext. ' + (21 + index), a.text, a.note),
      links: [['case', 'Case file'], ['directory', 'All desks'], next ? [next, agents[next].name + '’s desk »'] : ['final', 'Final report »']]
    });
  }

  function locker(index) {
    const item = evidence[index];
    sheet({
      label: 'Exhibits', line: 'Case #042 • Property of FFFBI',
      title: 'Evidence Locker', stamp: 'Bagged',
      body: `<div class="pr-cluster exhibits" aria-label="Exhibits" role="group">
        ${evidence.map((e, i) => `<button data-exhibit="${i}" aria-pressed="${i === index}">${'ABC'[i]}. ${e.item}</button>`).join('')}
        </div>` + report(item.art, item.alt, 'Exhibit ' + 'ABC'[index], item.text, item.note),
      links: [['case', 'Case file'], ['final', 'Final report'], [item.agent, agents[item.agent].name + '’s desk »']]
    });
  }

  const files = {
    case: () => sheet({
      label: 'Case #042', line: 'Incident report • 08:05', title: 'The Missing Doughnut', stamp: 'Urgent',
      body: report('missing', 'A pink doughnut with sprinkles', 'Last seen at 8:02', [
        'At 8:02 Chief Wally set a doughnut beside his coffee. At 8:03 he sneezed. At 8:04 the doughnut was gone.',
        'The break room was locked from the inside. The Chief was the only walrus in it.'
      ], 'Visit all five desks. And hurry. I’m starving! — W.'),
      links: [['evidence', 'Evidence'], ['final', 'Final report'], ['finn', 'Finn’s desk »']]
    }),
    evidence: () => locker(0),
    hotline: () => sheet({
      label: 'Line 01', line: 'Case #042 • Voicemail transcript', title: 'Chief’s Hotline', stamp: 'Priority',
      body: `<div class="pr-workspace calls">
        <figure><img src="hotline.svg" alt="" width="300" height="120"><figcaption>Chief Wally · Ext. 01</figcaption></figure>
        <div class="pr-stack copy">
          <p><b>08:05</b> “Wally here. We have a hole where a doughnut should be. Well, a bigger hole.”</p>
          <p><b>08:19</b> “Check the cameras. And ask Faye why she’s following me with a dustpan.”</p>
          <p><b>08:39</b> “Is it just me, or does the left side of the building smell like strawberries?”</p>
        </div>
      </div>`,
      links: [['case', 'Case file'], ['final', 'Final report'], ['izzy', 'Izzy’s desk »']]
    }),
    final: () => sheet({
      label: 'Case #042', line: 'Final report • 08:46', title: 'The hole truth', stamp: 'Case closed',
      body: report('wally', 'Chief Wally the walrus with the missing doughnut on his left tusk', 'Photo by Agent Flo', [
        'Faye handed the Chief a mirror. There was his breakfast, hanging from his left tusk.',
        'When he sneezed, he speared the doughnut. His moustache hid it from view. The Chief has since eaten the evidence.'
      ], 'New rule. Check both tusks before calling the Bureau. — W.'),
      links: [['case', 'Case file'], ['directory', 'All desks'], ['home', 'Back to HQ »']]
    }),
    directory: () => sheet({
      label: 'Personnel', line: 'Headquarters • Internal use', title: 'Agent Directory', stamp: 'Staff only',
      body: `<div class="pr-stack directory">
        ${names.map((key, i) => `<button data-file="${key}">
          <img src="${key}.svg" alt="" width="48" height="48">
          <strong>Agent ${agents[key].name}</strong><span>${agents[key].desk}</span><small>Ext. ${21 + i}</small>
        </button>`).join('')}
      </div>`,
      links: [['home', 'Back to HQ'], ['case', 'Open case #042 »']]
    }),
    about: () => sheet({
      label: 'Office', line: 'Headquarters • Est. before breakfast', title: 'About the Bureau', stamp: 'Official',
      body: `<div class="pr-stack copy">
        <p>The Fin, Fur and Feather Bureau of Investigation handles the cases too strange for ordinary detectives.</p>
        <p>We have five investigators, one walrus in charge and a very good dental plan.</p>
        <p class="note">Our motto — No clue too small. No lunch too early.</p>
      </div>`,
      links: [['directory', 'Agent Directory'], ['case', 'Open case #042 »']]
    }),
    help: () => sheet({
      label: 'Help', line: 'Desk manual • Page 1 of 1', title: 'Finding your way', stamp: 'Read me',
      body: `<div class="pr-stack copy">
        <p>Open <b>The Missing Doughnut</b> for the case briefing. Select a portrait to meet an agent and find their reports. Quick Reports opens the short desk copies of case #042.</p>
        <p>The Case Archives hold three investigations. Follow the yellow buttons through the reports, or use the file index to jump to any exhibit or conclusion. HQ takes you home.</p>
        <p>Use Back to retrace your steps. Tab moves between links and Enter opens them. Esc or × closes a desk copy.</p>
      </div>`,
      links: [['directory', 'Agent Directory'], ['case', 'Open case #042 »']]
    })
  };

  const originals = {
    case: ['cases/042.html', 'Full case file'],
    final: ['cases/042-closed.html', 'Full conclusion'],
    evidence: ['evidence.html', 'All exhibits'],
    directory: ['agents.html', 'All biographies'],
    hotline: ['hotline.html', 'Phone log'],
    about: ['archive.html', 'Visit the archives'],
    help: ['archive.html', 'Visit the archives']
  };
  function addOriginal(key) {
    const [href, label] = names.includes(key)
      ? ['agents/' + key + '.html', agents[key].name + '’s biography']
      : originals[key];
    const link = document.createElement('a');
    link.className = 'full-copy';
    link.href = href;
    link.textContent = label + ' »';
    paper.querySelector('header div').append(link);
  }

  function openFile(key) {
    if (key === 'home') return dossier.controller.close();
    if (names.includes(key)) desk(key);
    else files[key]();
    addOriginal(key);
    if (!dialog.open) dossier.controller.open();
    dialog.scrollTop = 0;
    document.getElementById('heading').focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.file) {
      // WebKit leaves focus on the previous control after a pointer click.
      // Let the native dialog remember the opener even when the file changes.
      if (!dialog.open) button.focus({ preventScroll: true });
      openFile(button.dataset.file);
    }
    if (button.dataset.exhibit !== undefined) {
      const index = Number(button.dataset.exhibit);
      locker(index);
      addOriginal('evidence');
      const selected = paper.querySelector('[aria-pressed=true]');
      const finding = paper.querySelector('.copy');
      finding.id = 'finding';
      selected.setAttribute('aria-describedby', 'finding');
      selected.focus({preventScroll: true});
    }
  });
  document.getElementById('close').addEventListener('click', () => dossier.controller.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dossier.controller.close();
  });
})();
