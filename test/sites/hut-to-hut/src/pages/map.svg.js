// The sheet itself, drawn at build time from the same height function as the trail data.
import { contour, toPath, height, peaks, W, H } from '../lib/geo.mjs'
import { huts, gates, trails } from '../lib/data.mjs'

const smooth = (x, y) => { // softer field for shading
  let t = 0
  for (const [i, j] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) t += height(x + i, y + j)
  return t / 5
}
const light = (x, y) => (smooth(x + 5, y) - smooth(x - 5, y)) * -0.72 + (smooth(x, y + 5) - smooth(x, y - 5)) * -0.69
const dark = (x, y) => -light(x, y)
const fill = (f, level, step) => toPath(contour(f, level, step, true))
const quad = (p) => 'M' + p.map(({ x, y }) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L')

// Two summits sit beside a hut. Keep their names clear of its label.
const spots = { Tornfluh: [0, -24, 'middle', 0, -10], Kesselhorn: [-10, 1, 'end', -10, 15] }
export function GET() {
  let minor = '', major = ''
  for (let h = 1000; h < 3300; h += 50) {
    const d = toPath(contour(height, h, 9))
    if (h % 250) minor += d; else major += d
  }
  const grade = (g) => trails.filter((t) => t.grade === g).map((t) => quad(t.points)).join('')
  const grid = [200, 400, 600, 800].map((x) => `M${x} 0V${H}`).join('') + [160, 320, 480].map((y) => `M0 ${y}H${W}`).join('')
  const lakes = [
    ['M372 318c6-13 30-17 48-11 14 5 17 17 9 26-10 11-34 13-47 7-10-5-14-13-10-22z', 401, 354, 'Karrsee'],
    ['M520 462c7-7 25-7 32 1 5 7-2 14-14 15-13 1-25-8-18-16zM560 474c6-5 19-4 22 3 2 6-5 10-13 10s-15-8-9-13z', 552, 503, 'Black Tarns'],
  ]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#f4ecd6"/>
<path fill="#cfdcb4" fill-rule="evenodd" d="M0 0H${W}V${H}H0z${fill(height, 1660, 9)}"/>
<path fill="#e6dfcf" fill-rule="evenodd" d="${fill(height, 2380, 9)}"/>
<path fill="#e3eef0" fill-rule="evenodd" d="${fill(height, 2740, 8)}"/>
<g fill="#4c5a62" fill-rule="evenodd"><path opacity=".1" d="${fill(dark, 28, 10)}"/><path opacity=".11" d="${fill(dark, 75, 10)}"/><path opacity=".13" d="${fill(dark, 130, 10)}"/></g>
<path fill="#fffdf4" opacity=".42" fill-rule="evenodd" d="${fill(light, 62, 10)}"/>
<g fill="none" stroke="#a9672f"><path stroke-width=".55" opacity=".6" d="${minor}"/><path stroke-width="1.15" opacity=".75" d="${major}"/></g>
<path fill="none" stroke="#35302a" stroke-width=".5" opacity=".28" d="${grid}"/>
<g fill="none" stroke="#3f86a3" stroke-width="2" stroke-linecap="round"><path d="M412 342c14 30-2 58 6 88s-10 54 6 82 6 44 14 58-6 40 4 70"/><path d="M572 487c-6 26-40 34-62 52s-44 22-70 30"/><path d="M846 268c30 30 46 38 70 72s50 60 84 74"/><path d="M438 72c22-10 40-32 66-40s34-18 40-32"/></g>
${lakes.map(([d]) => `<path d="${d}" fill="#a9d0d9" stroke="#3f86a3" stroke-width="1.3"/>`).join('')}
<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path stroke="#f8f2e2" stroke-width="5.5" opacity=".85" d="${grade('yellow')}${grade('red')}${grade('blue')}"/>
<path stroke="#a87400" stroke-width="2.4" d="${grade('yellow')}"/><path stroke="#c9381a" stroke-width="2.4" stroke-dasharray="9 4" d="${grade('red')}"/><path stroke="#1d5f8f" stroke-width="2.4" stroke-dasharray="2.5 5" d="${grade('blue')}"/></g>
<g font-family="Old Standard TT,Georgia,'Times New Roman',serif" font-style="italic" fill="#235f78" font-size="14" text-anchor="middle">${lakes.map(([, x, y, n]) => `<text x="${x}" y="${y}">${n}</text>`).join('')}</g>
<g font-family="Georgia,'Times New Roman',serif" fill="#25302b" text-anchor="middle" stroke="#f4ecd6" stroke-width="3" paint-order="stroke">${peaks.map((p) => { const [dx, dy, anchor, ex, ey] = spots[p.name] || [0, -10, 'middle', 0, 19]; return `<text x="${p.x + dx}" y="${p.y + dy}" text-anchor="${anchor}" font-size="17" letter-spacing="1">${p.name}</text><text x="${p.x + ex}" y="${p.y + ey}" text-anchor="${anchor}" font-size="12">${Math.round(height(p.x, p.y))}</text>` }).join('')}</g>
<g fill="#25302b">${peaks.map((p) => `<path d="M${p.x} ${p.y - 5}l5 9h-10z"/>`).join('')}</g>
<g stroke="#25302b" stroke-width="1.6">${huts.map((h) => `<rect x="${h.x - 4.5}" y="${h.y - 4.5}" width="9" height="9" fill="${h.features.includes('meals') ? '#c9381a' : '#fff'}"/>`).join('')}${gates.map((g) => `<circle cx="${g.x}" cy="${g.y}" r="5.5" fill="#25302b"/>`).join('')}</g>
<g font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="15" fill="#25302b" stroke="#f4ecd6" stroke-width="3.5" paint-order="stroke">${gates.map((g) => `<text x="${g.x > 900 ? g.x - 10 : g.x + 12}" y="${g.y + (g.x > 900 ? 22 : 5)}" text-anchor="${g.x > 900 ? 'middle' : 'start'}">${g.name}</text>`).join('')}</g>
</svg>`
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml' } })
}
