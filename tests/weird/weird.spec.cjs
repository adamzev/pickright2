const { test, expect } = require('@playwright/test')
const fs = require('fs'), path = require('path')
const docs = path.join(__dirname, '..', '..', 'docs')
const open = async (page, weird, creative) => {
  await page.route('**/*', (route) => { const f = path.resolve(docs, '.' + new URL(route.request().url()).pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? route.fulfill({ path: f }) : route.abort() })
  await page.addInitScript(([weird, creative]) => {
    window.BD_NO_TITLE = true
    if (weird) { localStorage.setItem('blockdash_weird', '1'); sessionStorage.setItem('blockdash_weird_theo', '1') }
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: creative, unlocked: true })
  }, [weird, creative])
  await page.goto('http://localhost/blockdash.html')
  await page.waitForFunction(() => window.BDGame)
  await page.evaluate(() => { window.BDWeirdWords.set(false); window.BDWeirdWords.set = () => {} })
  await page.evaluate(() => {
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'Weird test') window.testGame = { s, p }; return original(s, p, b) }
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 's' : '.').repeat(300))
    rows[10] = '..P' + '.'.repeat(290) + 'E' + '.'.repeat(6)
    BDGame.showPlay({ name: 'Weird test', bg: 'factory', rows }, BDGame.showMenu, false)
  })
}
for (const kind of ['flip', 'mirror', 'tilt', 'copies', 'dark', 'fakes', 'all']) test('zz look ' + kind, async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)))
  await open(page, true, false)
  await page.waitForFunction(() => window.testGame && testGame.s.state === 'run' && testGame.s.player.x > 12)
  await page.evaluate((k) => { for (const x of k === 'all' ? ['flip', 'tilt', 'copies'] : [k]) testGame.p.weirdBlocks.touch(x) }, kind)
  await page.waitForTimeout(900)
  await page.locator('#play-canvas').screenshot({ path: process.env.SHOT + '/k-' + kind + '.png' })
  expect(errors).toEqual([])
})
for (const n of [1, 2, 3]) test('they pop up, get touched, wear off, change nothing ' + n, async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)))
  await open(page, true, false)
  await page.waitForFunction(() => window.testGame && testGame.s.state === 'run')
  const got = await page.evaluate(async () => {
    const { s, p } = testGame, w = p.weirdBlocks, grid = JSON.stringify(s.grid), seen = new Set(), had = new Set(), off = new Set(); let most = 0, rows = new Set()
    const end = performance.now() + 22000
    while (performance.now() < end && s.state === 'run') {
      await new Promise((r) => setTimeout(r, 16))
      w.blocks().forEach((b) => { seen.add(b); rows.add(b.y) })
      const on = Object.keys(w.on()); most = Math.max(most, on.length)
      on.forEach((k) => had.add(k)); [...had].forEach((k) => { if (!on.includes(k)) off.add(k) })
    }
    return { state: s.state, tries: s.attempts, same: JSON.stringify(s.grid) === grid, seen: seen.size, had: had.size, off: off.size, most, rows: [...rows].sort(), x: s.player.x }
  })
  console.log(JSON.stringify(got))
  expect(got.same).toBe(true); expect(got.tries).toBe(1); expect(got.seen).toBeGreaterThan(3); expect(got.had).toBeGreaterThan(0); expect(got.off).toBeGreaterThan(0); expect(got.most).toBeLessThanOrEqual(3)
  expect(errors).toEqual([])
})
test('off without The Weird Update, and Creative never turns the picture', async ({ browser }) => {
  for (const [weird, creative] of [[false, false], [true, true]]) {
    const page = await browser.newPage()
    await open(page, weird, creative)
    await page.waitForFunction(() => window.testGame && testGame.s.state === 'run')
    const kinds = await page.evaluate(async () => {
      const { s, p } = testGame, w = p.weirdBlocks, kinds = new Set()
      if (s.creative) p.setFree(true)
      const end = performance.now() + 9000
      while (performance.now() < end) { await new Promise((r) => setTimeout(r, 30)); if (s.creative) s.player.x = 20 + (performance.now() / 100) % 200; w.blocks().forEach((b) => kinds.add(b.kind)) }
      return [...kinds]
    })
    console.log(weird, creative, kinds)
    if (!weird) expect(kinds).toEqual([])
    else { expect(kinds.length).toBeGreaterThan(0); expect(kinds.filter((k) => ['flip', 'mirror', 'tilt'].includes(k))).toEqual([]) }
    await page.close()
  }
})
