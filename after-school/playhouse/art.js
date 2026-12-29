// A little print shop. All coordinates are in the valley's 1000 x 640 drawing.
const Valley = (() => {
  const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('')
  const place = (id,x=0,y=0,s=1,angle=0) =>
    `<use href="#${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"/>`
  const group = (name,markup) => `<g id="${name}">${markup}</g>`
  const picture = (box,markup,cls='') => `<svg class="${cls}" aria-hidden="true" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">${markup}</svg>`
  const grad = (key,colors,radial=false,opts='') => {
    const stops = colors.split(' ')
    const kind = radial?'radialGradient':'linearGradient'
    return `<${kind} id="${key}" ${opts || (radial?'cx=".37" cy=".23" r=".8"':'x2="0" y2="1"')}>
      ${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="#${c}"/>`).join('')}
      </${kind}>`
  }
  const radial = (id,cols,opts) => grad(id,cols,true,opts)
  const ink = (x,y,size,label,fill,stroke='none',weight=0,angle=0) =>
    `<text transform="translate(${x} ${y}) rotate(${angle})" text-anchor="middle" font-family="Playroom Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="${size}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}" paint-order="stroke fill">${label}</text>`
  const paint = [
    grad('sky','147ee3 51c6fe b7f6ff'),grad('dusk','15104e 4144a0 ef9bce'),
    grad('fluff','ffffff ffffff c9edff'),grad('far','7bd08b 2c9d84'),
    grad('farther','86dcd6 69bfd4'),radial('hill','c0ea32 76c921 459f13 216e22','cx=".54" cy=".05" r=".82"'),
    radial('mid','adef24 83d61b 46ae20 257827','cx=".2" cy=".08" r=".87"'),
    radial('field','cafe41 94de24 61bf11 33930a','cx=".53" cy=".3" r=".76"'),
    radial('hedge','7aca18 439b06 157320 085924'),radial('leaf','bde837 72c41e 39891b 126422'),
    grad('sand','ffcd65 ffe893 ffe597 ffcb60'),grad('trunk','613818 965221 602d16',false,'x2="1" y2=".1"'),
    radial('lake','57edfc 23d7f4 26acdf 2083cd','cx=".35" cy=".8" r=".92"'),
    radial('red','ff9b67 ff3a19 ee0922 9d0434'),radial('honey','fff98b ffd60e ffa207 dc5f00'),
    radial('berry','ffa6ce ff498d e71370 b0005a'),radial('glass','f4ffff 73eaff 169ae3 1d52b2'),
    grad('sunny','fffd72 ffb007'),grad('gold','ffff8e ffcd0c fa8a00'),
    grad('plank','ffdb72 e89731 b65718'),grad('pole','fff7bd ffca74 b86825',false,'x2="1" y2="0"'),
    grad('china','fffffd dfeeff 8196c0'),grad('blue','57d7ff 259ce7 1063be'),
    grad('roof','ff8160 d0241b 781635'),grad('tiles','7663c6 613795 2e1b70'),
    grad('brick','ffde40 ff951e ff7010'),radial('orange','ffe462 ffab25 f6740e c63b10'),
    grad('canvas','ffffed fffaed d3e9ff 9eb0ed'),grad('stripe','ff7582 fc244e d5044a a60646'),
    grad('metal','769cc5 bddced f1faff 789cc6'),grad('mail','ef1451 fd2938 a30030')
  ].join('')
  const garden = `
  <filter id="starlight" color-interpolation-filters="sRGB">
    <feColorMatrix type="matrix" values=".41 0 .05 0 .03   .02 .49 0 0 .04  0 .21 .57 0 .15  0 0 0 1 0"/>
  </filter>
  <g id="spark"><circle r="16" fill="#ffeb48" opacity=".15"/><circle r="8" fill="#ffffa3" opacity=".35"/><circle r="3.7" fill="#ffff83"/></g>
  <g id="star"><path d="M0 -12 3.5 -4 12 -3 6 3 7 11 0 7 -8 11 -6 3 -12 -3 -3 -4Z" fill="url(#gold)" stroke="#e97306" stroke-width="1.2"/><path d="M0 -10 -1 0 -9 -2 -3 -3Z" fill="#fffba6"/></g>
  <path id="glint" fill="white" d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12"/>
  <g id="cloud">
   <path fill="url(#fluff)" stroke="#a5defd" stroke-width="2" d="M-58 12C-96 0 -69 -37 -40 -25C-38 -54 3 -50 8 -29C21 -52 55 -44 54 -21C87 -19 77 17 53 14C44 34 19 32 8 23C-7 41 -32 30 -36 20Q-51 24 -58 12Z"/>
   <path fill="none" stroke="#b2dbff" stroke-width="3" d="M-41 -24C-17 -16 -37 4 -47 -7M11 -28C-4 -10 18 2 25 -12M54 -20C51 -4 35 -8 41 -17M-35 20C-42 1 -21 -3 -20 10"/>
  </g>
  <g id="sun">
   ${repeat(12,i=>`<path transform="rotate(${30*i})" d="M-7 -31 Q-1 -43 -5 -55 Q7 -48 7 -30Z" fill="url(#gold)" stroke="#f98f0c" stroke-width="1.8"/>`)}
   <circle r="33" fill="url(#sunny)" stroke="#ff9e10" stroke-width="3"/>
   <path d="M-24 -14Q-16 -29 1 -28" stroke="white" stroke-width="4" opacity=".74" fill="none"/>
   <g fill="#583014"><ellipse cx="-8" cy="-3" rx="3.6" ry="6.5"/><ellipse cx="10" cy="-3" rx="3.6" ry="6.5"/></g>
   <g fill="#ff8835"><ellipse cx="-16" cy="7" rx="6.8" ry="4"/><ellipse cx="18" cy="7" rx="6.8" ry="4"/></g>
   <path d="M-11 8Q0 24 14 8" stroke="#982806" stroke-width="3.2" fill="none"/>
  </g>
  <g id="moon"><path d="M13 -42 A36 36 0 1 0 40 15 A45 45 0 1 1 13 -42Z" stroke="white" stroke-width="3" fill="#fff49e"/>
    ${place('star',20,-15,1.15)}${place('glint',-9,0,.9)}${place('glint',36,-36,.8)}
  </g>
  <g id="bush">
   <path fill="url(#hedge)" d="M-48 -3Q-57 -24 -36 -29C-43 -42 -21 -54 -13 -44Q0 -66 15 -47C28 -57 47 -44 46 -34C67 -35 72 -5 52 -4C36 5 -34 5 -48 -3"/>
   <path fill="#bfdc24" opacity=".4" d="M-44 -24Q-27 -35 -22 -21Q-31 -26 -44 -24M-26 -39Q-22 -51 -12 -38Q-20 -41 -26 -39M-10 -42Q-3 -61 11 -46Q-2 -50 -10 -42M19 -40Q39 -52 38 -30Q32 -41 19 -40"/>
  </g>
  <g id="tree">
   <ellipse rx="47" ry="8" fill="#144b14" opacity=".4"/>
   <path d="M-23 1Q-9 -10 -10 -49L-34 -88L-25 -91L-7 -69L-5 -107L9 -88L9 -59L28 -83L34 -77L10 -43Q9 -9 19 0L6 -2L0 4L-7 -3Z" fill="url(#trunk)" stroke="#663619" stroke-width="2"/>
   <path d="M-6 -47Q-2 -46 -7 -8M-1 -23L0 -11" stroke="#c18238" fill="none" stroke-width="3"/>
   <path fill="url(#leaf)" d="M-40 -66C-74 -58 -80 -98 -60 -104Q-72 -125 -48 -134Q-40 -154 -24 -154C-21 -182 23 -176 28 -156Q62 -157 60 -128C86 -120 80 -100 72 -95Q82 -67 54 -68Q36 -51 12 -64Q-9 -46 -23 -65Q-29 -57 -40 -66"/>
   ${place('bush',-18,-70,.88)}${place('bush',35,-85,.68)}
   <path d="M-48 -124Q-46 -143 -31 -142M-21 -153Q-11 -171 5 -162M22 -145Q42 -153 47 -134" fill="none" stroke="#c7ea45" stroke-width="6"/>
  </g>
  <g id="pine"><ellipse rx="22" ry="4" fill="#075222" opacity=".32"/><path d="M-4 -1L-4 -39H4V-1Z" fill="#79391c"/>
   <path d="M0 -110L20 -68L12 -70L27 -40L18 -43L32 -14Q6 -8 -32 -14L-18 -43L-28 -40L-12 -72L-21 -68Z" fill="#197231"/>
   <path d="M0 -110L-5 -68L-2 -69L-10 -41L-4 -42L-17 -12L-32 -14L-18 -43L-28 -40L-12 -72L-21 -68Z" fill="#409f31"/>
  </g>
  <g id="grass" fill="#368d0f"><path d="M-9 0Q-10 -6 -14 -8Q-5 -8 -5 -3Q-7 -14 -2 -18Q1 -13 0 -5Q5 -14 11 -11L4 -1Z"/><path d="M-4 0L-7 -8L-3 -4L-2 -12L0 0Z" fill="#c9ed27"/></g>
  <g id="bloom">
    <path fill="#14721e" d="M-2 14L-2 0H2V11Q7 4 15 5Q11 16 0 16Q-13 18 -13 8Q-3 7 -2 14"/>
    ${repeat(6,i=>`<ellipse transform="rotate(${60*i})" cy="-6" rx="4.3" ry="6.6" fill="currentColor"/>`)}
    <circle r="5" fill="url(#honey)"/><circle r="1.9" cx="-1" cy="-1" fill="#fff591"/>
  </g>
  <g id="fence">
   <path d="M-4 -27H46V-19H-4Z M-4 -14H46V-7H-4Z" fill="#eab265" stroke="#8e5126" stroke-width="1.6"/>
   <path d="M-6 0V-36L0 -44L6 -36V0Z" fill="#fff5c6" stroke="#9b5c2a" stroke-width="2"/>
   <path d="M3 -33V-2" stroke="#ffcc69" stroke-width="3"/>
   <circle cy="-23" r="1.7" fill="#774420"/>
  </g>`
  const flowers = (x,y,scale=1) => `<g transform="translate(${x} ${y}) scale(${scale})">
   ${['#ffa0e1','white','#ff433c','#fff244','#fff','#ff559c','white'].map((color,i) =>
     `<g color="${color}">${place('bloom',[-35,8,27,-10,-22,9,43][i],[-3,-19,-10,-18,7,5,0][i],[.73,1,.8,1,.88,.9,.6][i],i*23%40-20)}</g>`).join('')}
  </g>`
  const line = (id,points) => points.map(p=>place(id,...p)).join('')
  const horizon = `
    <path fill="url(#farther)" d="M0 158Q45 100 121 163Q168 120 238 174Q338 83 411 171L578 175Q604 148 637 152Q695 97 771 170Q831 113 889 168Q966 88 1000 124V329H0Z"/>
    <path fill="url(#far)" d="M0 210Q66 134 163 214Q233 120 300 197Q351 144 438 187Q500 109 620 211Q709 139 792 218Q833 170 880 197Q953 157 1000 174V359H0Z"/>
    <g opacity=".65">${line('pine',[[285,217,.4],[299,211,.54],[310,211,.36],[650,222,.47],[665,219,.64],[677,221,.4],[940,213,.67],[959,214,.81]])}</g>
    <path fill="url(#hill)" d="M0 237 Q128 182 294 236 Q470 135 700 235 Q847 181 1000 219V424H0Z"/>
    ${line('tree',[[340,237,.36],[378,219,.57],[624,224,.46],[653,241,.34],[968,303,.87]])}
    <path fill="url(#mid)" d="M0 233 Q225 192 389 291 T692 267 Q840 212 1000 231V462H0Z"/>
    ${line('bush',[[321,278,.55],[383,253,.56],[431,235,.36],[599,250,.47],[635,263,.63],[685,280,.94]])}
    <path fill="url(#field)" d="M0 354 Q215 314 350 328 Q592 250 780 321 Q950 378 1000 332V640H0Z"/>
    <path fill="#418d14" opacity=".32" d="M0 360Q126 308 445 401Q196 351 0 435M505 376Q860 261 1000 330V423Q885 308 505 376"/>
    <path id="road" fill="url(#sand)" stroke="#e8b340" stroke-width="2.4" d="M344 645C362 524 531 546 516 486C508 451 355 465 380 391C391 360 485 339 391 329C354 325 298 342 220 342L226 325C310 329 376 306 426 317C474 325 475 302 451 292Q402 272 491 218L513 219Q425 275 477 289Q506 299 495 324C560 300 621 333 680 311Q738 291 848 304L847 321Q739 309 698 334C632 369 590 328 512 357C432 386 409 401 491 413Q555 423 576 458Q608 472 712 446L734 481Q654 502 584 502C578 554 445 578 462 645Z"/>
    <path fill="none" stroke="#fff2a7" stroke-width="6" d="M376 640C407 561 518 557 534 508M421 414C388 383 460 357 484 348M585 329Q657 334 684 321"/>
    <path fill="#efbc54" d="M0 504Q119 404 392 394L412 429Q135 425 0 577"/>
    <path fill="#ffdd79" d="M0 510Q119 408 392 397L411 425Q135 421 0 572"/>
    ${line('fence',[[268,380,.89,-7],[305,375,.86,-8],[341,370,.77,-10],[375,364,.7,-10],[574,318,.62,2],[600,319,.64,0],[627,320,.61,-4],[653,318,.63,-8],[680,314,.62,-5]])}
    ${line('tree',[[13,329,1.39],[81,327,.94],[305,305,.74],[934,291,.8],[1000,302,1.44]])}
    ${line('bush',[[2,375,1.3],[62,364,.89],[281,351,.73],[331,328,.36],[687,322,.65],[932,334,1],[997,369,1.44]])}
  `

  // Every landmark stands on its own baseline, with a logo painted at the gate.
  const cottages = `
    <g id="window" stroke="#112d7f" stroke-width="3">
     <path d="M-16 1V-29A16 15 0 0 1 16 -29V1Z" fill="#ffe799"/>
     <path d="M-12 -3V-28A12 12 0 0 1 12 -28V-3Z" fill="url(#sunny)" stroke="#d56810" stroke-width="2"/>
     <path d="M-10 -28L-1 -36M-10 -19L8 -33" stroke="#fffee8" stroke-width="4"/>
     <path d="M0 -40V-3M-13 -21H13" stroke="#954009"/>
     <path d="M-19 -3H19V3H-19Z" fill="#fff8ca" stroke-width="2"/>
    </g>
    <g id="bluehouse">
     <ellipse cx="5" cy="-3" rx="140" ry="20" fill="#154820" opacity=".43"/>
     <g stroke="#102769" stroke-width="4">
      <path d="M-55 -164L-57 -214L-32 -217L-29 -163Z" fill="#db4c26"/>
      <path d="M-63 -213L-64 -224L-26 -227L-25 -216Z" fill="#ff9544"/>
      <path d="M-92 -7L-99 -121L-28 -187L100 -144L92 -14Z" fill="#1669bb"/>
      <path d="M-94 -133L-69 -187L61 -191L116 -130Z" fill="url(#tiles)"/>
      <path d="M-73 -180L60 -186M-81 -163L69 -166M-90 -144L75 -147" stroke="#a38bde" stroke-width="3"/>
      <path d="M-106 -7L-113 -118L-61 -193L-2 -124L-10 -6Z" fill="url(#blue)"/>
      <path d="M-131 -109L-63 -211L13 -120L6 -111L-62 -189L-120 -103Z" fill="#fff9d5"/>
      <path d="M-133 -115L-63 -216L14 -122L10 -115L-63 -202L-130 -103Z" fill="url(#roof)"/>
      <path d="M-12 -7L-17 -158L40 -232L102 -157L94 -3Z" fill="url(#blue)"/>
      <path d="M-16 -142L42 -212L98 -143L102 -163L40 -229L-18 -157Z" fill="#1555b4" stroke="none"/>
      <path d="M-37 -150L39 -248L122 -151L113 -142L40 -220L-25 -138Z" fill="#fffbd3"/>
      <path d="M-38 -154L39 -255L125 -156L120 -146L40 -237L-33 -140Z" fill="url(#roof)"/>
      ${repeat(6,i=>`<path d="M-103 ${-100+i*15}l86 -3M-8 ${-118+i*17}l100 1" stroke="#145caa" stroke-width="1.7"/>`)}
      <circle cx="41" cy="-177" r="22" fill="url(#honey)" stroke="#fff9d0" stroke-width="7"/>
      <path d="M41 -196V-159M22 -178H60" stroke="#914216"/>
      ${place('window',-62,-109,.96)}${place('window',-66,-40,1.03)}
      ${place('window',15,-97,.95)}${place('window',65,-97,.95)}
      <path d="M19 -9V-49A22 22 0 0 1 63 -49V-9Z" fill="#f35726" stroke="#fff4c4" stroke-width="7"/>
      <path d="M26 -38V-49A15 15 0 0 1 56 -49V-38Z" fill="url(#sunny)" stroke="#a2340e" stroke-width="2"/>
      <circle cx="55" cy="-28" r="4" fill="yellow" stroke="#ad4a0f" stroke-width="2"/>
      <path d="M-16 -83L-13 -18H-3L-6 -86M90 -86L85 -16H95L100 -81" fill="#ffeed6" stroke-width="2"/>
      <path d="M-29 -73L-11 -92L92 -92L111 -73Z" fill="url(#roof)"/>
      <path d="M-25 -72H107" stroke="#fff3b9" stroke-width="6"/>
      <path d="M-23 -17H107L98 -6H-20Z" fill="#ffd15a"/>
      <path d="M8 -14H76L86 3H-5Z" fill="url(#plank)" stroke-width="2"/>
      <path d="M5 -8H78M0 -2H82" stroke="#fff2a3" stroke-width="3"/>
      <path d="M-20 -37V-15M-11 -37V-15M-2 -37V-15M7 -37V-15M74 -37V-15M84 -37V-15M94 -37V-15M102 -37V-15M-22 -37H9M73 -37H105" stroke="#fff5c3" stroke-width="5"/>
     </g>
     ${place('bush',-97,-5,.72)}${place('bush',102,0,.56)}
     ${flowers(-112,-6,.5)}${flowers(105,1,.54)}
    </g>
    <g id="bear">
     ${place('bluehouse')}
     <g transform="translate(-13 8) rotate(-5)">
       <path d="M-118 0Q-117 -38 -89 -36L-65 -33Q-60 -58 -17 -50L78 -30Q105 -37 110 -5L105 13Q75 49 0 39L-96 34Z" fill="#14369b" stroke="#143486" stroke-width="5"/>
       <path d="M-118 -6Q-117 -42 -89 -41L-65 -38Q-60 -63 -17 -55L78 -35Q105 -42 110 -10L105 8Q75 44 0 34L-96 29Z" fill="#fffbdc" stroke="#fff" stroke-width="4"/>
       ${ink(-44,-9,45,'Bear','#ea7114','#933509',3,2)}
       ${ink(40,-12,22,'in the','#923a1b','none',0,6)}
       ${ink(-4,20,30,'Big Blue House','#1164ca','#092679',2,2)}
     </g>
    </g>
    <g id="spot"><ellipse rx="12" ry="16" fill="#ffa343"/><ellipse cy="-3" rx="12" ry="15" fill="#bb360f"/><path d="M-11 3Q-16 -24 5 -16Q-6 -14 -11 3" fill="#762815"/></g>
    <g id="curly">
      <ellipse cy="-5" rx="96" ry="13" opacity=".38" fill="#265a00"/>
      <g stroke="#9a3302" stroke-width="3">
       <path d="M-51 -101Q-115 -92 -106 -151Q-99 -186 -72 -172Q-57 -167 -53 -138L-12 -92Z" fill="url(#orange)"/>
       <path d="M12 -69C109 -63 110 -132 80 -147C59 -160 39 -139 56 -116Q66 -94 4 -102Z" fill="url(#orange)"/>
       <path d="M-71 -169Q-83 -191 -64 -202Q-42 -213 -31 -193Q-25 -184 -50 -162Z" fill="#81c932" stroke="#539217"/>
       <path d="M-45 1Q-46 -47 -65 -93C-92 -163 -8 -206 28 -172C62 -137 30 -103 9 -84C-4 -70 27 -29 29 -1Z" fill="url(#orange)"/>
      </g>
      <path d="M-60 -111C-70 -157 -13 -185 10 -170M61 -137Q74 -146 85 -126M-96 -149Q-94 -166 -83 -163" stroke="#ffe580" stroke-width="7" fill="none"/>
      <path d="M-61 -181L-46 -197M-57 -180L-36 -184" stroke="#53a51c" stroke-width="5"/>
      ${line('spot',[[-81,-131,.69,-21],[75,-107,.66,16],[6,-139,1.2,34],[-42,-119,.67,13],[-13,-98,.63,27],[-35,-78,.49,-14],[-4,-57,.46,-7]])}
      <path d="M-35 -5V-24A17 22 0 0 1 -1 -24V-5Z" fill="#bd4717" stroke="#ffce4a" stroke-width="4"/>
      <circle cx="-10" cy="-22" r="3" fill="#ffef26"/>
      ${flowers(-55,-1,.49)}${flowers(54,-6,.56)}
    </g>
    <g id="heroes">
      ${place('curly')}
      <g transform="translate(13 -1) rotate(4)">
       <path d="M-109 -33Q-6 -47 98 -39L91 30L-91 40Z" stroke="#14521b" stroke-width="8" fill="#289943"/>
       <path d="M-109 -37Q-6 -51 98 -43L91 26L-91 36Z" stroke="#fffac5" stroke-width="4" fill="#048f60"/>
       ${ink(-5,-13,27,'HIGGLYTOWN','#fff7cd','#114921',3,-2)}
       ${ink(0,22,43,'HEROES','#ffde10','#134f2a',4,-3)}
       ${place('star',-87,9,.81)}${place('star',85,4,.82)}
      </g>
    </g>`
  const tents = `
    <g id="flag"><path d="M0 2V-47" stroke="#843d27" stroke-width="4"/><path d="M0 -47Q-17 -50 -35 -36Q-17 -37 0 -26Z" fill="url(#stripe)" stroke="#9a1942" stroke-width="2"/><circle cy="-49" r="4.5" fill="url(#gold)"/></g>
    <g id="tent">
      <ellipse cx="0" cy="-4" rx="160" ry="23" fill="#196022" opacity=".5"/>
      ${place('flag',-88,-151,.99)}${place('flag',91,-151,.95)}${place('flag',1,-194,1.25)}
      <g stroke="#981137" stroke-width="3">
      <path d="M-111 -108 Q-112 -53 -146 -10Q0 15 146 -10Q115 -48 111 -108Z" fill="url(#canvas)"/>
      <path d="M-111 -108Q-112 -53 -146 -10L-120 -6Q-95 -43 -91 -108M111 -108Q112 -53 146 -10L120 -6Q95 -43 91 -108M-66 -108Q-72 -40 -89 -2L-55 0Q-44 -69 -44 -108M66 -108Q72 -40 89 -2H55Q44 -69 44 -108" fill="url(#stripe)" stroke="none"/>
      <path d="M-55 0Q-8 -36 -18 -111H18Q7 -36 55 0Z" fill="#441445" stroke="#e23b3b"/>
      <path d="M-61 0Q-4 -69 -32 -110H32Q4 -69 61 0L38 4Q0 -29 0 -78Q-4 -26 -42 4Z" fill="url(#stripe)" stroke="#ffca00" stroke-width="5"/>
      <path d="M-126 -119L-88 -156Q-38 -148 0 -201Q36 -151 91 -156L127 -117V-101Q6 -80 -126 -101Z" fill="url(#canvas)"/>
      <path d="M-126 -119L-88 -156Q-88 -137 -99 -113ZM-73 -109Q-60 -143 -88 -156Q-45 -153 -43 -107ZM-35 -168Q-36 -143 -33 -107L-75 -109Q-65 -152 -35 -168ZM-15 -109L0 -201L21 -107ZM35 -168Q36 -143 33 -107L75 -109Q65 -152 35 -168ZM74 -109Q63 -143 91 -156Q45 -153 43 -107ZM126 -118L91 -156Q88 -137 99 -113Z" fill="url(#stripe)" stroke="none"/>
      ${repeat(9,i=>`<path transform="translate(${(i-4)*28} ${-109-(i-4)**2*.64})" d="M-14 0H14V15A14 14 0 0 1 -14 15Z" fill="url(#${i%2?'canvas':'stripe'})" stroke="#541754" stroke-width="1.6"/>`)}
      <path d="M-126 -119Q0 -98 126 -119" fill="none" stroke="#ffa806" stroke-width="8"/>
      <path d="M-126 -119Q0 -98 126 -119" fill="none" stroke="#fff899" stroke-width="3.5"/>
      </g>
      ${place('star',0,-143,2)}${place('star',-92,-128,.99)}${place('star',92,-128,.99)}
      ${flowers(-125,-4,.53)}${flowers(120,-3,.52)}
    </g>
    <g id="circus">
      ${place('tent')}
      <g transform="translate(0 5) rotate(4)">
       <path d="M-97 -17L-87 21Q-50 42 0 44Q66 37 89 17L94 -15Z" stroke="#681043" fill="#cc1f3e" stroke-width="4"/>
       <ellipse cy="-5" rx="100" ry="41" fill="#fff6bc" stroke="#a91343" stroke-width="5"/>
       <ellipse cy="-7" rx="95" ry="39" fill="#fffcf0" stroke="#ffb510" stroke-width="5" stroke-dasharray="1 10"/>
       ${ink(-3,-5,45,"JoJo’s","#ef1843","#7e093c",3,-6)}
       ${ink(3,24,32,'CIRCUS','#007bca','#042f8b',2,-4)}
       ${place('star',-87,-9,1.15,-13)}${place('star',85,-17,1.17,12)}
      </g>
    </g>`
  const airport = `
    <g id="rocket">
      <g transform="rotate(-9)">
       <ellipse cx="9" cy="-36" rx="24" ry="39" fill="url(#glass)" stroke="#730a25" stroke-width="5"/>
       <path d="M5 -21Q-11 -96 -56 -73Q-93 -54 -85 -13Z" fill="url(#glass)" stroke="#8f0c22" stroke-width="5"/>
       <path d="M-68 -48Q-60 -61 -47 -62M5 -57Q8 -64 12 -63" stroke="#fff" stroke-width="6" fill="none"/>
       <path d="M-20 -36Q48 -32 83 -65L100 -62Q79 -18 43 -2" fill="url(#red)" stroke="#971330" stroke-width="3"/>
       <path d="M19 -35L99 -49L98 -3L24 -2Z" fill="url(#red)" stroke="#971330" stroke-width="3"/>
       <ellipse cx="95" cy="-26" rx="13" ry="24" fill="#ff8722" stroke="#9d0f28" stroke-width="4"/>
       <ellipse cx="100" cy="-26" rx="8" ry="16" fill="#541125"/>
       <path d="M-114 -26C-103 -46 15 -42 37 -24C83 13 -86 41 -113 1Q-121 -13 -114 -26" fill="url(#red)" stroke="#881435" stroke-width="4"/>
       <path d="M-105 -20Q-88 -32 -38 -30" stroke="#ffc19a" stroke-width="5" fill="none"/>
       <ellipse cx="-23" cy="-6" rx="13" ry="12" fill="url(#glass)" stroke="#bc1a26" stroke-width="4"/>
       <path d="M0 -9Q9 -20 86 -7Q104 -4 95 3Q72 17 0 8Z" fill="url(#red)" stroke="#921727" stroke-width="3"/>
       <ellipse cx="23" cy="13" rx="33" ry="17" fill="url(#red)" stroke="#a31025" stroke-width="3"/>
       <ellipse cx="-4" cy="14" rx="7" ry="13" fill="#650d2b" stroke="#fe795a" stroke-width="3"/>
       <path d="M-47 -75L-61 -98" stroke="#8e1235" stroke-width="4"/>
       <circle cx="-62" cy="-99" r="10" fill="url(#red)" stroke="#8e1235" stroke-width="2.5"/>
      </g>
    </g>
    <g id="hangar">
     <g class="slope"><path d="M-123 -24Q-80 -186 48 -176Q159 -178 214 -98Q268 -89 286 6L138 57L-111 18Z" fill="url(#hill)"/>
     ${place('tree',193,-58,.92)}${place('bush',171,-13,1.14)}${place('bush',233,-10,1.24)}</g>
     <path d="M-112 -12Q-112 -148 20 -154Q145 -155 145 -12Z" stroke="#656984" stroke-width="4" fill="url(#metal)"/>
     <path d="M-91 -12Q-86 -135 22 -134Q118 -134 126 -12Z" fill="#1d2343" stroke="#366688" stroke-width="5"/>
     <path d="M-44 -129L88 -128M-69 -114H110M-82 -101H115M-84 -88H120" stroke="#94adc4" stroke-width="10"/>
     <path d="M-80 -84H114" stroke="#ffa507" stroke-width="5"/>
     <path d="M-92 -14H126L183 17Q98 41 -180 14Z" fill="url(#metal)" stroke="#5a7191" stroke-width="3"/>
     <ellipse cx="-39" cy="2" rx="125" ry="14" opacity=".54" fill="#273a5f"/>
     ${place('bush',141,1,.79)}${flowers(150,0,.8)}
     ${place('rocket',-40,-21,1.18)}
    </g>
    <g id="einsteins">
     ${place('hangar')}
     <g transform="translate(-17 32) rotate(-5)">
      <ellipse rx="128" ry="42" cy="6" fill="#072573"/>
      <ellipse rx="127" ry="41" fill="#fff" stroke="#2485ca" stroke-width="5"/>
      <ellipse rx="120" ry="34" fill="none" stroke="#91dcff" stroke-width="2"/>
      ${ink(-6,-4,26,'Little','#d51631','#fff',4)}
      ${ink(-1,22,38,'Einsteins','#126dd7','#112969',2)}
      ${place('star',70,-13,.98)}${place('star',-64,-14,.88)}
     </g>
    </g>`
  const pond = `
    <g id="lily">
      <path d="M0 0L20 -6A22 9 0 1 1 7 -9Z" fill="#52bf1b" stroke="#188837" stroke-width="2.5"/>
      <path d="M0 0Q-17 -5 -16 -14Q-6 -13 -4 -7Q-2 -19 2 -20Q8 -14 7 -7Q16 -16 17 -11Q13 0 0 0" fill="#ff83c8" stroke="#cd347f" stroke-width="2"/>
      <path d="M0 0L-6 -9L0 -5L6 -10L4 -1Z" fill="#ffe72c"/>
    </g>
    <g id="duck">
      <ellipse rx="47" ry="10" fill="none" stroke="#abf9ff" stroke-width="4"/>
      <g stroke="#c47214" stroke-width="2.4">
       <path d="M-2 -26Q-21 -16 -37 -31Q-40 5 6 1Q43 -2 23 -23Z" fill="url(#honey)"/>
       <path d="M-18 -63Q18 -67 24 -48L34 -38L14 -24L-9 -24Q-21 -28 -16 -44Z" fill="none" stroke="none"/>
       <circle cx="13" cy="-33" r="19" fill="url(#sunny)"/>
       <path d="M16 -31Q26 -32 37 -35Q39 -26 20 -24Z" fill="#ff7a0b"/>
       <path d="M-24 -22Q-14 -27 2 -19Q1 -6 -13 -10Q-23 -12 -24 -22" fill="#ffec4c"/>
      </g>
      <circle cx="17" cy="-38" r="4" fill="#322127"/><circle cx="18" cy="-39" r="1.5" fill="#fff"/>
    </g>
    <g id="post">
     <ellipse rx="71" ry="11" fill="#285510" opacity=".44"/>
     <g transform="rotate(-7)" stroke="#723010" stroke-width="4">
       <path d="M-8 0L-14 -100H14L9 0Z" fill="url(#pole)"/>
       <path d="M-45 -105Q-45 -139 -15 -139H37Q69 -139 69 -103V-64L-45 -58Z" fill="url(#mail)" stroke="#901029"/>
       <path d="M-44 -104Q-44 -139 -15 -139Q12 -138 12 -104V-61L-44 -59Z" fill="#560f28" stroke="#ff7857"/>
       <path d="M-44 -60L-69 -47Q-76 -27 -38 -31L10 -60Z" fill="#ff4331" stroke="#941231"/>
       <path d="M25 -92V-158H56V-135H31V-92Z" fill="url(#gold)" stroke-width="3"/>
       <circle cx="28" cy="-91" r="8" fill="#ffeb72" stroke-width="2"/>
       <g transform="translate(-31 -79) rotate(18)" stroke="#776089" stroke-width="2.5">
        <rect x="-45" y="-16" width="68" height="44" rx="4" fill="#fffdf1"/>
        <path d="M-43 26L-10 -4L21 24M-44 -15L-10 14L22 -15Z" fill="#fff"/>
        <path d="M-10 18Q-29 5 -18 1Q-12 -1 -10 5Q-4 -3 0 3Q4 8 -10 18" fill="#ef2765" stroke="none"/>
       </g>
       <path d="M-59 -41H65L58 -4H-55Z" fill="url(#plank)"/>
       ${ink(2,-15,23,'Postcards','#713011','#fff3b8',3)}
     </g>
     ${flowers(51,14,.53)}${flowers(-31,9,.47)}
     ${place('glint',-59,-116,1.04)}
    </g>
    <g id="foreground">
     <path fill="url(#hill)" d="M0 471Q193 415 309 463Q366 491 331 535Q286 596 224 640H0Z"/>
     <path d="M54 497C97 458 349 430 332 497Q328 518 301 533C263 542 311 557 255 576Q134 614 0 560V526Z" stroke="#4a9e0a" fill="#b4ec21" stroke-width="7"/>
     <path d="M54 497C97 458 349 430 332 497Q328 518 301 533C263 542 311 557 255 576Q134 614 0 560V526Z" stroke="#d3ea57" fill="url(#lake)" stroke-width="4"/>
     <path stroke="#8ef5ff" stroke-width="4" fill="none" d="M116 485q59 -29 145 -20M283 511q39 -12 31 -22M165 565q44 6 83 -12M123 512h27M156 526h24M260 480h15M211 543h30"/>
     ${line('lily',[[148,503,.74],[169,554,.91],[267,535,.84],[296,488,.61]])}
     ${line('grass',[[179,452,1],[300,454,1],[329,470,.81],[281,567,1.2],[792,608,1.3],[518,586,1.3],[501,558,1.4],[611,591,1.6],[546,345,.86],[719,357,.84],[343,300,.79],[453,276,.57],[722,271,.74],[966,392,1.5],[221,386,1],[333,536,.81],[528,390,.9]])}
     ${line('bush',[[28,427,.92],[-8,473,1.11],[1004,567,1.65],[997,642,2],[886,650,1.47],[800,674,1.3],[693,679,1.25],[558,701,1.8],[224,673,1.25],[116,654,1.51],[13,647,1.89]])}
     ${[[54,389,.8],[119,395,.58],[249,424,.57],[282,437,.66],[337,507,.51],[452,499,.88],[364,568,.82],[323,596,1.21],[261,606,.84],[550,617,1.14],[918,582,1.2],[976,548,.93],[582,378,.59],[528,302,.5],[389,282,.51],[88,604,.82],[28,575,.81],[390,335,.41],[662,344,.45],[942,366,.78],[891,339,.49],[861,614,1]].map(p=>flowers(...p)).join('')}
    </g>`

  const script = `<g id="disney" fill="currentColor" fill-rule="evenodd">
   <path d="M4 11C23 -9 94 11 97 41C101 73 45 73 18 52C-3 36 21 31 35 31L35 18Q41 14 43 31C53 30 69 34 67 40Q64 47 58 42Q63 40 58 39L43 37L44 59C74 63 95 53 85 34Q66 5 6 12Q3 14 4 11ZM35 37Q-2 38 35 56Z"/>
   <path d="M36 59Q36 70 42 66L44 59ZM100 21C87 8 126 -6 130 7Q136 16 109 23Q100 29 100 21ZM106 18Q125 15 125 7Q118 5 106 18ZM102 16L113 7Q102 10 102 16ZM103 32Q107 23 111 31L112 58Q107 63 103 58Z"/>
   <path d="M153 31Q163 31 154 25C141 22 117 26 117 36Q116 43 142 44Q158 48 141 54Q122 57 123 50Q126 48 138 53Q150 51 140 48Q115 42 118 54C124 65 153 64 157 52Q161 38 141 38L125 36Q121 34 153 31Z"/>
   <path d="M160 57Q159 31 167 29Q171 29 185 48Q186 36 179 19Q182 15 188 23Q202 45 191 57Q186 62 169 41Q170 70 160 57ZM202 37Q193 29 199 28L230 23L235 29L211 33L209 39L226 37L228 43L207 46L205 53L232 49L228 57Q198 68 197 55L199 46L196 43Z"/>
   <path d="M239 52Q224 35 249 18Q252 20 245 28Q236 38 242 44Q270 10 274 31C278 48 260 59 248 56Q240 69 239 82Q232 87 230 78ZM250 49Q268 45 268 32Q262 32 250 49Z"/>
   </g>`
  function logo(){
    const letters = [...'playhouse'].map((letter,i)=>ink([29,49,68,88,108,131,152,172,191][i],[54,45,41,39,36,39,43,46,53][i],i===1?39:38,letter,
      ['#009bdd','#ed1543','#8042b3','#e32c2d','#0096d7','#71ac06','#aa329d','#fa4a08','#0aa5d8'][i],'none',0,[-26,-16,-11,-6,3,5,8,15,23][i])).join('')
    return picture('0 0 220 101',`<path d="M13 69C-10 40 23 4 58 13Q83 17 98 7C119 -5 128 13 154 10C212 -1 233 63 192 72C152 74 139 106 110 95C80 81 61 75 39 78Q22 80 13 69Z" stroke="#82dc14" stroke-width="7" fill="#fff926"/>
      ${letters}<g color="#ed1631">${place('disney',56,46,.422,2)}</g>`)
  }
  function map(night=false) {
    return `<path fill="url(#${night?'dusk':'sky'})" d="M0 0H1000V290H0Z"/>
      ${night?repeat(58,i=>place('glint',i*353%997,i*i*139%170,.24+(i%6)/13)) : ''}
      <g opacity="${night?.23:.99}">${line('cloud',[[24,109,.77],[267,61,.98],[636,76,.67],[727,43,.82],[986,118,.87]])}</g>
      <g class="ground">${horizon}${place('foreground')}</g>
      ${night?line('spark',[[41,383,.78],[27,403,.58],[329,361,.96],[351,348,.73],[568,368,.63],[595,348,.75],[243,445,.8],[284,476,.53],[318,439,.67],[525,598,.73],[552,571,.89],[626,588,.69],[961,562,.89],[927,577,.54]]):''}`
  }
  const definitions = picture('0 0 1 1',`<defs>${paint}${garden}${cottages}${tents}${airport}${pond}${script}</defs>`,'drawings')
  return { definitions, logo, map, picture, place, ink, flowers }
})()
