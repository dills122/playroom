// Package just the tutorial. No Astro dependencies in the Playroom runtime.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../',import.meta.url))
const scratch = mkdtempSync(join(tmpdir(), 'pinecone-'))
const project = join(scratch,'pinecone-fm')
const site = resolve(process.argv[3] || join(repo,'starters/astro'))
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED:'1', TZ:'UTC' }
function run(cmd, args, cwd = project, extra = {}) {
  return execFileSync(cmd, args, { cwd, env:{...env,...extra}, encoding:'utf8' })
}
try {
  mkdirSync(project)
  for (const name of ['src','README.md','astro.config.mjs','package.json'])
    cpSync(join(repo,'examples/astro-radio',name), join(project,name), {recursive:true})
  const archive = process.argv[2] ? resolve(process.argv[2]) : join(scratch, JSON.parse(run('npm',
    ['pack','--json','--ignore-scripts','--pack-destination',scratch],repo))[0].filename)
  const manifest = join(project,'package.json')
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  cpSync(archive,join(project,'playroom-theme.tgz'))
  pkg.dependencies['playroom-theme'] = 'file:playroom-theme.tgz'
  writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n')
  // Reuse the pinned Astro dependency graph and prune the other framework fixtures.
  cpSync(join(repo,'test/frameworks/package-lock.json'),join(project,'package-lock.json'))
  run('npm',['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund','--prefer-offline'])
  const files = readdirSync(project,{recursive:true}).sort()
  for (const file of files) utimesSync(join(project,file),946684800,946684800)
  const bundle = join(scratch,'pinecone-fm.zip')
  run('zip', ['-X','-q',bundle,...files])
  // Build what comes out of the download, without an enclosing node_modules.
  const clean = join(scratch,'extracted')
  run('unzip',['-q',bundle,'-d',clean])
  run('npm',['ci','--ignore-scripts','--prefer-offline','--no-audit','--no-fund'],clean)
  run('npm',['run','build'],clean,{
    SITE_BASE:'/playroom/starters/astro/', PUBLIC_STARTER:'pinecone-fm.zip', PUBLIC_GUIDE:'/playroom/docs/components/'
  })
  const output = join(clean,'dist')
  const assets = join(site,'_astro')
  if (existsSync(assets)) for (const name of readdirSync(assets)) {
    if (!existsSync(join(output,'_astro',name)) && /\.(css|woff2|js)$/.test(name)) rmSync(join(assets,name))
  }
  cpSync(output,site,{recursive:true})
  cpSync(bundle,join(site,'pinecone-fm.zip'))
  console.log('Pinecone FM built from the extracted starter in', site)
} finally {
  rmSync(scratch,{recursive:true,force:true})
}
