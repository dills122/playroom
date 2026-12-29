// Draw each animal in a 360 × 320 field. The same drawings become small field stamps.
const ink = '#163e30'
const butter = '#fff0ad'
const green = '#9cd840'
const honey = '#ffb12e'
const nut = '#ab6338'
const pine = '#497d31'
const path = (d, fill = 'none', w = 6) => `<path d="${d}" fill="${fill}" stroke-width="${w}"/>`
const oval = (x,y,w,h,c,s=6) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke-width="${s}"/>`
const dot = (x,y,r,c) => oval(x,y,r,r,c,0)
const eyes = (x,y,r=25) => oval(x,y,r,r*1.16,'#fffbd7',r*.16) +
  oval(x+2,y+4,r*.62,r*.82,ink,0) + dot(x-r*.15,y-r*.22,r*.22,'white') + dot(x+r*.32,y+r*.38,r*.1,'white')
const twin = f => f + `<g transform="translate(360 0) scale(-1 1)">${f}</g>`
const cheek = (x,y) => oval(x,y,16,8,'#ff925e',0)
const ripple = oval(180,273,153,18,'#317b67',0) + path('M13 281q65 31 146 20M234 296q73-6 98-17','none',4)
const lily = ripple + path('M287 302C95 332-53 272 62 239C200 197 448 255 306 294L219 272Z','#69b137') +
  path('M51 249q16 31 130 33l-72 8Q59 284 51 249M296 249q15 15-29 23l51 2q19-16-22-25','#abdf4b',0)
const frog = lily +
  twin(path('M120 236C67 273 26 188 53 176Q80 163 103 199Z','#7fbd31')) +
  oval(180,196,88,69,green) + oval(180,209,63,51,butter,3) +
  twin(path('M95 185Q104 228 127 248Q88 253 105 263Q96 280 128 272Q147 286 154 272Q176 282 173 264L157 250L142 198',green)) +
  path('M74 110C45 14 151-1 162 66Q180 63 198 66C211-2 310 13 286 106C355 217 33 222 74 110Z',green) +
  path('M75 130Q162 145 292 126C296 204 74 210 75 130',butter,0) +
  twin(eyes(118,80,33) + cheek(100,135) + dot(164,112,4,ink) +
    oval(92,55,4,9,'#dfff80',0) + oval(125,230,6,5,'#739823',0) +
    path('M119 255l-12 7M139 259l-10 12M155 261l-1 10','none',3)) +
  oval(178,82,9,6,'#72ac27',0) + dot(194,91,4,'#72ac27') +
  path('M114 131Q179 152 246 130C223 177 148 182 114 131Z','#5c3729',5) +
  path('M148 157Q176 138 215 155Q184 174 148 157','#f6886d',0)

const whiskers = twin(path('M121 149l-67-10M116 159l-66 7M115 168l-52 20','none',4))
function mammal(mask) {
  const fur = mask ? '#938a78' : nut
  return ripple + path('M222 259C322 297 365 153 300 159C276 165 308 210 201 211Z',fur) +
    (mask ? path('M303 158q4 20 36 24l-1 22q-30-4-49-25ZM280 189q25 28 55 31l-16 20q-31-11-59-40Z',ink,0) : '') +
    oval(180,211,84,69,fur) + oval(180,230,60,48,'#ffd59c',0) +
    twin(oval(110,233,26,43,fur) + path('M97 211l2 15m9-18 2 15','none',4) +
        oval(102,63,34,34,fur) + dot(102,63,20,'#693725')) +
    oval(180,123,111,91,fur) + oval(180,157,94,54,'#ffdc9a',0) +
    (mask ? twin(path('M77 125Q86 61 150 101L180 146Q146 133 114 162Q91 155 77 125',ink,0)) : '') +
    twin(eyes(123,116,21) + cheek(102,156)) +
    path('M149 148Q155 132 211 148Q191 184 178 174Z',ink) + oval(169,149,11,4,'#fff7d8',0) +
    path('M180 174q-15 20-31 2m31-2q11 18 31 2','none',4) + whiskers
}
const turtle = ripple +
  path('M42 219C57 37 264 52 275 219Z',pine) +
  path('M49 178L119 139 107 102 119 139 194 145 216 113 194 145 166 209 119 139','#82b533') +
  path('M39 201Q135 224 281 203L260 248Q116 275 29 219Z',honey) +
  path('M56 216l70 12m21 7 45-1','#ff8053',9) +
  twin(oval(104,245,38,31,'#6ba149') + path('M91 266l5-14m11 21 3-15','none',4)) +
  path('M191 224Q214 208 207 138L284 131Q287 224 262 227',green) +
  oval(252,119,80,64,green) +
  path('M195 155Q265 167 325 130Q294 212 195 155',butter,0) +
  eyes(226,104,22) + eyes(289,101,18) + cheek(208,138) + path('M244 141q22 22 52-4','none',4)
const gator = ripple + path('M38 205Q35 111 115 164L131 52 284 136 331 182 314 253Q197 303 38 205','#799e3f') +
  path('M41 222L8 174l66 16-21-28 64 32L162 74L269 250Z',pine) +
  oval(184,143,84,91,green) + eyes(146,103,34) + eyes(220,100,39) +
  path('M99 158C172 122 200 194 267 155C321 108 347 180 337 210Q289 281 135 228Q80 185 99 158',green) +
  path('M123 200Q215 251 337 210Q306 329 123 200Z',butter) +
  path('M156 216l11-18 12 26 30 7 14 25 15-22 34-2 16-27 14 19','#fffbd7',4) +
  dot(283,158,6,ink) + dot(311,161,6,ink) + cheek(116,176)
const duck = ripple +
  path('M288 181l51-28q-17 159-239 115Q43 245 94 148Z','#a64f39') +
  path('M156 193Q174 256 332 186Q281 253 222 255C161 257 120 210 156 193Z','#71bfad') +
  path('M198 218q37 14 79 3M190 234l50 8','#fffde4',6) +
  path('M75 156Q53 50 118 42Q246 10 271 160L211 132Q190 211 75 156Z','#1b7762') +
  path('M86 127Q140 170 157 156L224 92 173 158 251 156 186 184Q120 215 86 127','#fffbdc',0) +
  eyes(139,97,26) + path('M90 98q-20 47-68 41 21 62 102 18Z','#ff8846') + dot(82,139,5,ink)
const heron = path('M148 198l-21 101M202 180l59 40-51 54','none',10) +
  path('M139 186Q81 184 32 272Q187 249 222 204Q264 180 215 132Q177 95 249 75L199 44C57 78 237 144 139 186Z','#fffbcd') +
  path('M13 274Q91 123 176 175Q238 221 13 274Z','#87a6ac') +
  path('M54 250L124 206M89 244L156 203','none',5) +
  oval(222,68,62,45,'#e7eadb') + path('M197 30L103 9 169 51 261 42Q244 7 197 30',ink,2) +
  path('M248 74l101 28-101 10Z',honey) + eyes(226,64,21) +
  path('M81 283h97M175 301h87','none',4)
const dragonfly =
  twin(path('M177 182C-47 45 11-18 85 48Q142 92 177 182Z','#b4f3ee') +
      path('M178 173C-49 98 23 272 178 173Z','#cff4f6') +
      path('M29 168Q74 167 179 176L54 56M80 190l91-18-58-74','none',3)) +
  oval(180,225,16,82,'#37aeca') + path('M165 268l29 1m-28-23h28m-30 37h29','none',5) +
  oval(180,183,39,51,green) + oval(180,126,64,55,green) +
  twin(eyes(136,100,32) + cheek(142,142)) + path('M157 148q23 24 46 0','none',4)
const drawings = {frog, otter:mammal(false), raccoon:mammal(true), duck, heron, dragonfly, gator, turtle}
function portrait(animal) {
  return `<svg aria-hidden="true" viewBox="0 0 360 320" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${drawings[animal.id]}</svg>`
}
