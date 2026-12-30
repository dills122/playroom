// Sample art stays local, separate from the package and from uploaded pictures.
const lanternCove = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5346ac"/><stop offset=".34" stop-color="#ce80ce"/><stop offset=".61" stop-color="#ffba80"/><stop offset="1" stop-color="#fff3b2"/></linearGradient>
    <linearGradient id="sea" x2=".2" y2="1"><stop stop-color="#328fb5"/><stop offset=".5" stop-color="#287b9e"/><stop offset="1" stop-color="#24396e"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#fff9ab"/><stop offset="1" stop-color="#ffd785" stop-opacity="0"/></radialGradient>
    <linearGradient id="tower"><stop stop-color="#ffa778"/><stop offset=".34" stop-color="#fff6bf"/><stop offset=".64" stop-color="#ffe6af"/><stop offset="1" stop-color="#d8918f"/></linearGradient>
    <linearGradient id="apple"><stop stop-color="#f79871"/><stop offset=".48" stop-color="#fa6c5b"/><stop offset="1" stop-color="#ab385e"/></linearGradient>
    <path id="spark" d="M0-10L2-2 9 0 2 2 0 10 -2 2 -9 0 -2-2Z"/>
    <path id="wave" d="M0 0q9 8 18 0q9 8 18 0"/>
    <path id="fir" d="M-7 0v-17h-20l14-22h-11l11-18h-7L0-98l18 41h-7l12 18H13l13 22H5V0Z"/>
  </defs>
  <path fill="url(#sky)" d="M0 0h900v348H0Z"/>
  <g fill="#ffe2c0" opacity=".54">
    <path d="M-22 119q20-22 54-16Q49 64 75 95q21-9 32 12q43-1 54 12Z"/>
    <path d="M226 173q12-18 56-17q18-51 61-31q44-41 63 16q33-6 44 15q42-2 66 17Z"/>
    <path d="M663 221q29-14 73-11q-5-33 36-33q16-57 66-36q50-64 103-12v92Z"/>
  </g>
  <path fill="url(#glow)" d="M228-6H712v486H228Z"/>
  <circle cx="470" cy="233" r="65" fill="#fffab4"/>
  <path fill="#ffc58e" d="M322 253h232l-148 9zm106 14h209l-170 7z"/>
  <g fill="#fff8bb">
    <use href="#spark" x="292" y="50"/><use href="#spark" x="584" y="100"/><use href="#spark" x="381" y="75"/><use href="#spark" x="842" y="68"/><use href="#spark" x="66" y="48"/>
    <path d="M440 28h3v3h-3zM231 93h4v4h-4zM617 42h5v5h-5zM330 32h4v4h-4zM557 67h3v3h-3zM795 39h3v3h-3zM352 103h4v4h-4zM856 96h4v4h-4z"/>
  </g>
  <path fill="#886ba5" d="M0 312Q50 193 123 257q68-68 172 17q29-29 91 9q58 33 164-11t137 12q113-114 213-63v137H0Z"/>
  <path fill="#484e89" d="M0 228q88 24 120 45q143-38 194 15l130 29q61-25 137-21q79-43 129-28t72 1Q846 226 900 238v115H0Z"/>
  <path fill="url(#sea)" d="M0 314h900v196H0Z"/>
  <path fill="#ffd198" d="M0 314h900l-380 4 49 6-148 5 126 8-86 7-74-6 32-5-37-9 57-3Z"/>
  <path fill="#78d9cf" opacity=".7" d="M900 336l-239 8 10 4 112 1-130 7 198 2-97 7 146 1zM197 369l146 4-66 5 80 2-170 6zm44 71l191-4-25 4-128 6Z"/>
  <g fill="none" stroke="#9ce0db" stroke-linecap="round" stroke-width="4">
    <use href="#wave" x="336" y="353"/><use href="#wave" x="291" y="404"/><use href="#wave" x="354" y="477"/><use href="#wave" x="607" y="339"/><use href="#wave" x="700" y="408"/><use href="#wave" x="592" y="463"/><use href="#wave" x="837" y="379"/><use href="#wave" x="467" y="455"/>
  </g>
  <g stroke="#342e59" stroke-linejoin="round" stroke-linecap="round" stroke-width="5">
    <path d="M361 203q12-8 20 7q7-17 21-14m-103 44q10-6 17 6q5-15 18-12M558 196q11-11 22 2q6-12 16-11" fill="none" stroke-width="4"/>
    <g fill="#22566b"><use href="#fir" x="63" y="307"/><use href="#fir" x="255" y="355"/><use href="#fir" x="862" y="320"/></g>
    <path fill="#825679" d="M-20 333Q52 277 169 323l2 22 59 12 21 34-62 6-28 50-181 32Z"/>
    <path fill="#318d70" d="M-15 309q31-31 102-17q151-34 210 54l-16 12-32-10q-30 27-73 1q-27 19-57 2q-22 18-52 2l-87 10Z"/>
    <path fill="#82bd62" d="M25 307q141-54 240 27q-81-17-147 2Q19 347-4 324Z" stroke="none"/>
    <!-- A striped lighthouse. -->
    <path fill="url(#tower)" d="M129 180h63l22 143q-58 17-108 0Z"/>
    <path fill="#ef5e58" stroke="none" d="M123 222q34 8 73 0l4 25q-44 7-81 0Zm-8 52q38 9 89 1l4 27q-55 9-97-2Z"/>
    <rect x="130" y="122" width="60" height="57" rx="6" fill="#ffec70"/>
    <path fill="#ffe586" opacity=".45" stroke="none" d="M181 151L548 53l-8 107-362 4Z"/>
    <path fill="url(#apple)" d="M111 129l48-42 50 42z"/>
    <path d="M159 87V60l38 10-38 6z" fill="#ffe563"/>
    <circle cx="160" cy="150" r="15" stroke="none" fill="#fffccb"/>
    <path d="M144 207v-7q0-17 15-17t15 17v7Zm-2 121v-24q0-21 17-21t17 21v24Z" fill="#36456c"/>
    <path fill="#70435b" d="M109 169h102l-5 14h-93Z"/>
    <path d="M110 167v-16h100v16m-82 0v-15m64 0v-15" fill="none" stroke-width="3"/>
    <!-- Balloon. -->
    <path fill="none" d="M658 161l20 62h38l21-62m-46 62-5-42m19 42 4-42"/>
    <path fill="url(#apple)" d="M676 195c-80-68-60-149 21-149s101 81 21 149Z"/>
    <path fill="#ffdb75" d="M688 195c-68-96-14-149 9-149s77 53 9 149Z"/>
    <path fill="url(#apple)" d="M693 195q-20-91 4-149q24 58 4 149Z"/>
    <path d="M627 118q33 35 70 5q37 30 70-5" fill="none"/>
    <path d="M678 196h40m-43 21h46l-6 28h-35Z" fill="#ffc567"/>
    <path d="M683 227h28" stroke="#9f5d55" stroke-width="4"/>
    <!-- Tiny boat. -->
    <path d="M540 307v97m-29 0v-12" fill="none"/>
    <path d="M530 319q-29 25-55 61l55-4Z" fill="#fff5bc"/>
    <path d="M551 330l38 47-38-4Z" fill="#f6866e"/>
    <path d="M538 309l-27 6 27 7" fill="#ffde65"/>
    <path fill="#ee7258" d="M463 394q55 10 149 0l-24 29H483Z"/>
    <path d="M477 406q73 8 117 0" stroke="#fff5c9" stroke-width="6"/>
    <path d="M450 419q26 15 47 2q49 13 81 0q32 13 49-4" stroke="#b5f8e2" fill="none" stroke-width="8"/>
    <path d="M-20 425q79-18 138-3l84-13 11 45 37 22 83 35H-23ZM920 437q-47-21-87-3l-44 49-91 43h225Z" fill="#3e496c"/>
    <path fill="#20596b" d="M-10 435q91 23 158 14l60 9-2 13q47-13 68 27q36-6 70 26H-9ZM936 467q-20-20-61-13q-14-59-42-25q-3 48-25 47q-40-2-52 30l-91 19h278Z"/>
  </g>
</svg>`)

// Both cove pictures share the same coordinates. The room has its own layout.
const lanternNight = lanternCove.replace('5346ac', '131344').replace('ce80ce', '252673')
  .replace('ffba80', '5440a0').replace('fff3b2', '827cbb').replace('fff9ab', 'a7b7ff')
  .replace('ffd785', '8076df').replace('fffab4', 'fffbea').replace('ffe2c0', '6d79bc')
  .replace('ffc58e', 'a3b5f1').replace('ffd198', 'bbc9ff').replace('886ba5', '543f84')
  .replace('328fb5', '435ea0').replace('287b9e', '303d79').replace('24396e', '111843')
  .replace('82bd62', '48867e').replace('318d70', '295873')
const lanternRoom = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510">
  <defs>
    <radialGradient id="walls"><stop stop-color="#fff2a8"/><stop offset="1" stop-color="#c66453"/></radialGradient>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#181752"/><stop offset="1" stop-color="#8b79d2"/></linearGradient>
    <linearGradient id="brass"><stop stop-color="#d38c4d"/><stop offset=".38" stop-color="#ffe582"/><stop offset="1" stop-color="#edac5e"/></linearGradient>
    <path id="star" d="M0-12 3-3 11 0 3 3 0 12 -3 3 -11 0 -3-3Z"/>
  </defs>
  <path fill="url(#walls)" d="M0 0h900v510H0z"/>
  <g stroke="#7c3950" fill="none" stroke-width="6" opacity=".45">
    <path d="M68 0v400M174 0v400M280 0v400M386 0v400M492 0v400M598 0v400M704 0v400M810 0v400"/>
  </g>
  <g stroke="#372544" stroke-width="7" stroke-linejoin="round">
    <path fill="#763849" d="M0 374H900v136H0zM0 0H900v21L0 45z"/>
    <path fill="#bd6854" d="M-5 352H906v52H-5z"/>
    <circle cx="664" cy="189" r="153" fill="url(#brass)"/>
    <circle cx="664" cy="189" r="129" fill="url(#sky)"/>
    <g fill="#fff6b3" stroke="none">
      <path d="M682 95a53 53 0 1 0 53 79 65 65 0 0 1-53-79"/>
      <use href="#star" x="590" y="145"/><use href="#star" x="626" y="91"/><use href="#star" x="744" y="209"/>
      <use href="#star" x="617" y="211"/><use href="#star" x="696" y="233"/>
    </g>
    <path fill="#334a8a" d="M554 249q52-15 106 0t116 0q-112 139-222 0z"/>
    <path fill="none" stroke="#96dbdf" d="M626 265l64 1-35 10 15 10"/>
    <path fill="#63314b" d="M131 47h211v175H131z"/>
    <path fill="#ffe6a0" d="M153 174l11-105 154 20-13 106z"/>
    <path fill="none" stroke="#aa4351" stroke-dasharray="8 8" d="M182 148q10-64 43-19t58-1"/>
    <path stroke="#aa4351" d="M273 107l28 28m0-28-28 28"/>
    <path fill="#f1934b" d="M0 382l472-16 150 144H0Z"/>
    <path fill="#813f59" d="M76 297l166 18 153-24 84 151-185 23-222-18Z"/>
    <path fill="#fff0b7" d="M94 282q86-19 143 20 61-50 148-24l67 139q-108-18-168 25-90-40-190-22Z"/>
    <path fill="none" d="M237 302l47 140M123 324l82 3m-77 26 94 3m-86 25 69 4m76-62 83-10m-74 38 91-13m-80 43 93-15" stroke="#915959"/>
    <path fill="url(#brass)" d="M748 358h100v25H748zM765 330h66v28h-66zM756 315q-30-57 41-98 70 38 40 98z"/>
    <path fill="#fff289" d="M760 309q-9-38 38-74 49 37 36 74z"/>
  </g>
</svg>`)
