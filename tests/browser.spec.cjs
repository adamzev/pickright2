// Plays Block Dash in a real Chrome, for what the other tests can't see: how the
// page is laid out, and where taps and drags land. Run with npm run test:browser
// (it uses the Chrome that's installed; nothing goes over the internet).
const { test, expect } = require('@playwright/test')
const path = require('node:path')
const fs = require('node:fs')

const docs = path.resolve(__dirname, '..', 'docs')
const origin = 'http://localhost:8765' // never really asked: the files come straight from docs/
const home = origin + '/blockdash.html'
test.use({ serviceWorkers: 'block' })

let errors
test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = path.resolve(docs, '.' + decodeURIComponent(url.pathname))
    if (url.origin !== origin || !file.startsWith(docs + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return route.abort()
    return route.fulfill({ path: file })
  })
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = undefined // a phone with its browser bars showing
    window.BD_NO_TITLE = true // no title countdown
  })
})
test.afterEach(() => expect(errors).toEqual([]))

// ---- helpers ----
const flat = () => { // 40 wide, grass along the bottom
  const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(40))
  rows[10] = '..P' + '.'.repeat(37)
  return rows
}
// play a flat level in Creative; the game's insides are kept in window.testGame
const playCreative = (page) => page.evaluate((rows) => {
  localStorage.blockdash_creative_v1 = JSON.stringify({ on: true, unlocked: true })
  const original = window.BDPlayPhysics
  window.BDPlayPhysics = (s, p, b) => {
    if (p.level.name === 'Tap check') window.testGame = { s, p } // (not the little pictures)
    return original(s, p, b)
  }
  BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
}, flat())
// the middle of a square on the screen, and how much empty bar there is around the picture
const onScreen = (page, x, y) => page.locator('#play-canvas').evaluate((c, [x, y]) => {
  const { s, p } = window.testGame, r = c.getBoundingClientRect()
  const scale = Math.min(r.width / c.width, r.height / c.height)
  const left = r.left + (r.width - c.width * scale) / 2, top = r.top + (r.height - c.height * scale) / 2
  return {
    x: left + (x + 0.5 - s.camX) * p.TS * s.zoom * scale, y: top + (y + 0.5 - s.camY) * p.TS * s.zoom * scale,
    bars: { sides: r.width - c.width * scale, ends: r.height - c.height * scale }, bottom: top + c.height * scale
  }
}, [x, y])
const placed = (page) => page.evaluate(() => {
  const { grid, template } = window.testGame.s
  return grid.flatMap((row, y) => row.flatMap((ch, x) => (ch !== template[y][x] ? [[x, y]] : [])))
})
// a fast drag straight across: the mouse is only seen at the two ends
const swipe = async (page, canvas, from, to, down) => {
  await canvas.scrollIntoViewIfNeeded()
  const b = await canvas.boundingBox()
  await page.mouse.move(b.x + b.width * from, b.y + b.height * down)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * to, b.y + b.height * down)
  await page.mouse.up()
}

// ---- phones ----
test.describe('Phone, bars at the sides', () => {
  test.use({ screen: { width: 844, height: 390 }, viewport: { width: 844, height: 320 }, isMobile: true, hasTouch: true })

  test('Drawing a level picture leaves the menu scrollable', async ({ page }) => {
    await page.goto(home)
    const state = await page.evaluate(() => {
      BDGame.drawOffPage(BDGame.builtinLevels()[0], true)
      return { playing: !!document.querySelector('#play-canvas'), locked: getComputedStyle(document.body).overflowY === 'hidden' }
    })
    expect(state).toEqual({ playing: false, locked: false })
    await page.mouse.move(400, 180)
    await page.mouse.wheel(0, 400)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  })

  test('A Creative tap lands on the square you see', async ({ page }) => {
    await page.goto(home)
    await playCreative(page)
    const at = await onScreen(page, 5, 4)
    expect(at.bars.sides).toBeGreaterThan(20)
    await page.touchscreen.tap(at.x, at.y)
    expect(await placed(page)).toEqual([[5, 4]])
  })
})

test.describe('Phone, bars above and below', () => {
  test.use({ screen: { width: 844, height: 390 }, viewport: { width: 560, height: 390 }, isMobile: true, hasTouch: true })

  test('A tap lands right, and a tap on a bar places nothing', async ({ page }) => {
    await page.goto(home)
    await playCreative(page)
    const at = await onScreen(page, 5, 8)
    expect(at.bars.ends).toBeGreaterThan(20)
    await page.touchscreen.tap(at.x, at.y)
    expect(await placed(page)).toEqual([[5, 8]])
    await page.touchscreen.tap(at.x + 60, at.bottom + 20)
    expect(await placed(page)).toEqual([[5, 8]])
  })

  test('The phone layout is on while you play and off afterwards', async ({ page }) => {
    await page.goto(home)
    await playCreative(page)
    const on = () => page.evaluate(() => document.body.classList.contains('phone-play'))
    expect(await on()).toBe(true)
    await page.evaluate(() => { BDGame.drawOffPage(BDGame.builtinLevels()[0], true) })
    expect(await on()).toBe(true)
    await page.evaluate(() => { window.testGame.p.stop(); BDGame.showMenu() })
    expect(await on()).toBe(false)
  })
})

// ---- drawing: a fast drag leaves no gaps ----
test('Level Maker: one swipe fills 20 squares and saves at most twice', async ({ page }) => {
  await page.goto(home + '?edit')
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Swipe check', rows }]); BDGame.showMenu() }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.locator('#editor-canvas').evaluate((c) => {
    const original = Storage.prototype.setItem
    window.levelWrites = 0
    Storage.prototype.setItem = function (k, v) {
      if (k === 'blockdash_levels_v1') window.levelWrites++
      return original.call(this, k, v)
    }
    const r = c.getBoundingClientRect()
    c.setPointerCapture = () => {} // (made-up pointers can't be captured)
    const send = (type, x) => c.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 1, pointerType: 'mouse',
      clientX: r.left + (x + 0.5) * r.width / 40, clientY: r.top + 5.5 * r.height / 12
    }))
    send('pointerdown', 2)
    send('pointermove', 21)
    send('pointerup', 21)
  })
  await expect.poll(() => page.evaluate(() => BDGame.loadLevels()[0].rows[5].slice(2, 22))).toBe('g'.repeat(20))
  expect(await page.evaluate(() => window.levelWrites)).toBeLessThanOrEqual(2)
})

test('Tiny arena carving: no gaps, and one Undo takes back the drag', async ({ page }) => {
  await page.goto(home + '?edit')
  await page.evaluate((rows) => {
    BDGame.saveLevels([{ name: 'Carving check', rows, tiny: rows.map((r) => r.slice(0, 22)) }])
    BDGame.showMenu()
  }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.locator('.place-group button', { hasText: 'Tiny arena' }).evaluate((b) => b.click()) // (in a closed menu)
  await page.locator('button', { hasText: 'Carving pen' }).click()
  const level = await page.locator('#editor-canvas').boundingBox()
  await page.mouse.click(level.x + level.width * 5.5 / 22, level.y + level.height * 11.5 / 12)
  const block = page.locator('canvas:not(#editor-canvas)').filter({ visible: true })
  let big = null, size = 0 // the block being carved is the biggest other picture
  for (const c of await block.all()) { const b = await c.boundingBox(); if (b && b.width > size) { size = b.width; big = c } }
  await swipe(page, big, 0.03, 0.97, 0.53)
  const cracks = () => page.evaluate(() => BDGame.loadLevels()[0].tinyCracks)
  expect((await cracks())['5,11'].slice(32, 36)).toBe('ffff')
  await page.locator('button', { hasText: 'Undo' }).first().click()
  expect(await cracks()).toBeUndefined()
})

test('Art Studio: no gaps', async ({ page }) => {
  await page.goto(home)
  await page.locator('button', { hasText: 'More' }).first().click()
  await page.locator('button', { hasText: /^\W*Art/ }).first().click()
  const canvas = page.locator('#art-canvas')
  const saved = () => page.evaluate(() => localStorage.blockdash_art_v1 || '')
  const before = await saved()
  await swipe(page, canvas, 0.03, 0.97, 0.53)
  expect(await saved()).not.toBe(before)
  // every pixel along the way is now the one color
  const colors = await canvas.evaluate((c) => {
    const { data, width } = c.getContext('2d').getImageData(0, Math.floor((8.5 / 16) * c.height), c.width, 1)
    return Array.from({ length: 16 }, (_, i) => { const at = Math.floor(((i + 0.5) / 16) * width) * 4; return data.slice(at, at + 3).join() })
  })
  expect(new Set(colors).size).toBe(1)
})

test('Movie editor: no gaps, and one Undo takes back the drag', async ({ page }) => {
  await page.goto(home)
  await page.evaluate(() => { // every official level beaten, so the movie can be opened
    localStorage.blockdash_best_v1 = JSON.stringify(Object.fromEntries(BDGame.builtinLevels().map((l) => ['b:' + l.name, 1])))
    BDGame.showMenu()
  })
  await page.locator('button', { hasText: 'Edit the movie' }).first().click()
  const canvas = page.locator('.story-edit > canvas')
  const drawn = () => page.evaluate(() => { // the squares drawn on in each row
    const all = Object.values(JSON.parse(localStorage.blockdash_story_blocks || '{}'))
    const keys = all.flatMap((movie) => Object.values(movie).flatMap((part) => Object.keys(part || {})))
    return keys.map((k) => k.split(',').map(Number)).sort((a, b) => a[0] - b[0])
  })
  expect(await drawn()).toEqual([])
  await swipe(page, canvas, 0.03, 0.97, 0.53)
  const squares = await drawn()
  expect(squares.length).toBeGreaterThan(8)
  expect(squares.map(([x]) => x)).toEqual(squares.map((_, i) => squares[0][0] + i))
  await page.locator('.story-edit button', { hasText: 'Undo' }).click()
  expect(await drawn()).toEqual([])
})

// ---- backgrounds ----
test('A Background change block splits the background where it is, both ways', async ({ page }, info) => {
  await page.goto(home)
  const kinds = await page.evaluate(async () => {
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(60))
    rows[10] = '..P' + '.'.repeat(57)
    rows[10] = rows[10].slice(0, 12) + '\u01ad' + rows[10].slice(13)
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: true, unlocked: true })
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'Split') window.testGame = { s, p }; return original(s, p, b) }
    const drawn = [], art = window.BDArt, was = art.drawBackground
    art.drawBackground = (...a) => { drawn.push(a[1]); return was(...a) }
    BDGame.showPlay({ name: 'Split', bg: 'overworld', rows, notes: { '12,10': 'factory' } }, BDGame.showMenu, false)
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const at = async (x) => {
      window.testGame.s.player.x = x
      window.testGame.s.camX = Math.max(0, x - 6)
      await wait(60)
      drawn.length = 0
      await wait(120)
      return { drawn: [...new Set(drawn)].sort(), here: window.testGame.s.bgNow }
    }
    await wait(300)
    return [await at(3), await at(14), await at(35), await at(3)]
  })
  await page.screenshot({ path: info.outputPath('split.png') })
  expect(kinds[0]).toEqual({ drawn: ['factory', 'overworld'], here: null })
  expect(kinds[1]).toEqual({ drawn: ['factory', 'overworld'], here: 'factory' })
  expect(kinds[2]).toEqual({ drawn: ['factory'], here: 'factory' })
  expect(kinds[3]).toEqual({ drawn: ['factory', 'overworld'], here: null })
})

test('A Background change (down) block changes the background from it down', async ({ page }, info) => {
  await page.goto(home)
  const got = await page.evaluate(async () => {
    // his level: ground with a hole in it, a tunnel at the bottom, and the factory at its end
    const rows = Array.from({ length: 24 }, (_, y) => Array.from({ length: 60 }, (_, x) =>
      y < 7 || (x > 13 && x < 19) || (y > 18 && y < 22 && x > 13) ? '.' : 'g'))
    for (const y of [22, 23]) rows[y].fill('g')
    rows[6][2] = 'P'
    rows[7][15] = '\u0227'
    rows[21][30] = '\u01ad'
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: true, unlocked: true })
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'Down') window.testGame = { s, p }; return original(s, p, b) }
    const drawn = [], art = window.BDArt, was = art.drawBackground
    art.drawBackground = (...a) => { drawn.push(a[1]); return was(...a) }
    BDGame.showPlay({ name: 'Down', bg: 'overworld', rows: rows.map((r) => r.join('')), notes: { '15,7': 'castle', '30,21': 'factory' } }, BDGame.showMenu, false)
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const at = async (x, y) => {
      Object.assign(window.testGame.s.player, { x, y, vy: 0 })
      await wait(150)
      drawn.length = 0
      await wait(100)
      return { drawn: [...new Set(drawn)].sort(), here: window.testGame.s.bgNow }
    }
    await wait(300)
    const out = [await at(16, 21), await at(28, 21), await at(33, 21), await at(17, 21), await at(11, 6)]
    return out
  })
  await page.screenshot({ path: info.outputPath('down.png') })
  expect(got.map((g) => g.here)).toEqual(['castle', 'castle', 'factory', 'castle', null])
  expect(got[1].drawn).toEqual(['castle', 'factory'])
  expect(got[4].drawn).toEqual(['castle', 'overworld'])
})

test('Factory blocks go in a level from the Level Maker, and you can stand on them', async ({ page }, info) => {
  await page.setViewportSize({ width: 1300, height: 1300 })
  await page.goto(home)
  await page.evaluate(() => localStorage.setItem('blockdash_packs', '["tech"]'))
  await page.goto(home + '?edit')
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Tap check', rows }]); BDGame.showMenu() }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('factory')
  for (const [name, x] of [['Factory block (out)', 3], ['Factory block (in)', 4]]) {
    await page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
    await page.locator('#editor-canvas').evaluate((c, x) => {
      const r = c.getBoundingClientRect()
      c.setPointerCapture = () => {}
      for (const type of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: r.left + (x + 0.5) * r.width / 40, clientY: r.top + 8.5 * r.height / 12
      }))
    }, x)
  }
  await expect.poll(() => page.evaluate(() => BDGame.loadLevels()[0].rows[8].slice(3, 5))).toBe('\u0228\u0229')
  await page.screenshot({ path: info.outputPath('factory.png') })
  await playCreative(page)
  await page.waitForTimeout(300)
  const feet = await page.evaluate(async () => {
    const { s } = window.testGame
    s.grid[8][3] = '\u0228'
    s.grid[8][4] = '\u0229'
    Object.assign(s.player, { x: 3.5, y: 5, vy: 0 })
    await new Promise((r) => setTimeout(r, 1200))
    return s.player.y
  })
  expect(feet).toBeGreaterThan(6)
  expect(feet).toBeLessThan(8)
})

test('The outside of a factory: wall, window, roof and chimney are kept, listed and solid', async ({ page }, info) => {
  await page.setViewportSize({ width: 1300, height: 1300 })
  await page.goto(home)
  await page.evaluate(() => localStorage.setItem('blockdash_packs', '["tech"]'))
  await page.goto(home + '?edit')
  const W = '\u022a', N = '\u022b', R = '\u022c', C = '\u022d'
  const rows = flat()
  const put = (y, s) => { rows[y] = rows[y].slice(0, 5) + s + rows[y].slice(5 + s.length) }
  put(4, '.....' + C + '..'); put(5, '.....' + C + '..'); put(6, R.repeat(8))
  put(7, W.repeat(8)); put(8, W + N + W + N + W + N + W + W); put(9, W.repeat(8)); put(10, W.repeat(8))
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Outside', rows }]); BDGame.showMenu() }, rows)
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('factory')
  for (const name of ['Factory wall', 'Factory window', 'Factory roof', 'Factory chimney']) {
    await expect(page.getByText(name, { exact: true }).filter({ visible: true }).first()).toBeVisible()
  }
  expect(await page.evaluate(() => BDGame.loadLevels()[0].rows)).toEqual(rows)
  await page.screenshot({ path: info.outputPath('outside.png') })
  await playCreative(page)
  await page.waitForTimeout(300)
  const feet = await page.evaluate(async (kinds) => {
    const { s } = window.testGame, out = []
    for (const k of kinds) {
      for (const x of [3, 4]) s.grid[8][x] = k
      Object.assign(s.player, { x: 3.5, y: 5.5, vy: 0 })
      await new Promise((r) => setTimeout(r, 900))
      out.push(s.player.y > 6 && s.player.y < 8)
    }
    return out
  }, [W, N, R, C])
  expect(feet).toEqual([true, true, true, true])
})

test('A Mini bot rolls about, turns round at walls, beeps when bumped and never hurts', async ({ page }, info) => {
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(40))
    rows[10] = '..P...s..\u022e..s' + '.'.repeat(27)
    const sounds = [], was = window.BDMusic.sfx
    window.BDMusic.sfx = (k, ...a) => { sounds.push(k); return was(k, ...a) }
    BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
    const { s } = window.testGame, bot = s.critters[0], faces = new Set(), xs = []
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const hold = () => Object.assign(s.player, { x: 3, y: 10 - 0.9 + 0, vy: 0 })
    for (let i = 0; i < 160; i++) { hold(); s.state = 'run'; await wait(30); faces.add(bot.face); xs.push(bot.x) }
    const hp = s.hp
    for (const x of [6, 12]) s.grid[10][x] = '.' // (no walls to run into: only the bot could hurt you)
    Object.assign(s.player, { x: bot.x, y: bot.y - 0.2, vy: 0 })
    await wait(400)
    return { faces: [...faces].sort(), min: Math.min(...xs), max: Math.max(...xs), beeped: sounds.includes('bot'), gone: bot.gone, hurt: s.hp < hp, state: s.state }
  })
  await page.screenshot({ path: info.outputPath('bot.png') })
  expect(got.faces).toEqual([-1, 1])
  expect(got.min).toBeGreaterThanOrEqual(6.9)
  expect(got.max).toBeLessThanOrEqual(11.3)
  expect(got).toMatchObject({ beeped: true, gone: false, hurt: false, state: 'run' })
})

test('More bots: they all attack, the advanced one jumps a hole and shoots, and each can be stomped', async ({ page }, info) => {
  await page.setViewportSize({ width: 1300, height: 1300 })
  await page.goto(home)
  await page.evaluate(() => localStorage.setItem('blockdash_packs', '["tech"]'))
  await page.goto(home + '?edit')
  const rows = flat()
  rows[10] = '..P..\u022e.\u022f.\u0230.\u0231' + '.'.repeat(28)
  rows[7] = '.'.repeat(13) + '\u0232' + '.'.repeat(26)
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Bots', rows }]); BDGame.showMenu() }, rows)
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('bot')
  for (const name of ['Mini bot', 'Mini hostile bot', 'Normal bot', 'Advanced bot', 'Drone bot']) {
    await expect(page.getByText(name, { exact: true }).filter({ visible: true }).first()).toBeVisible()
  }
  expect(await page.evaluate(() => BDGame.loadLevels()[0].rows)).toEqual(rows)
  await page.waitForTimeout(300)
  await page.screenshot({ path: info.outputPath('bots.png') })
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const play = (row, high) => {
      const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(40))
      rows[10] = row.padEnd(40, '.')
      if (high) rows[7] = high.padEnd(40, '.')
      BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
      return window.testGame.s
    }
    const watch = async (s, ms, x, look) => {
      for (const end = performance.now() + ms; performance.now() < end;) { Object.assign(s.player, { x, y: 10.1, vy: 0 }); s.state = 'run'; look && look(); await wait(16) }
    }
    const out = { hurts: {}, stomps: {}, lasers: {} }
    // left alone with you standing still, each one gets you
    for (const [name, row, high] of [['bad', '..P....\u022f'], ['normal', '..P....\u0230'], ['advanced', '..P.......\u0231'], ['drone', '..P', '........\u0232']]) {
      const s = play(row, high), hp = s.hp
      let shot = false
      await watch(s, 3300, 3, () => { shot = shot || s.arrows.some((a) => a.laser) })
      out.hurts[name] = s.hp < hp
      out.lasers[name] = shot
    }
    // how many stomps each takes
    for (const [name, k] of [['bad', '\u022f'], ['normal', '\u0230'], ['advanced', '\u0231'], ['drone', '\u0232']]) {
      const s = play('..P....' + k), c = s.critters[0]
      await wait(100)
      let n = 0
      while (!c.gone && n < 5) {
        s.state = 'run'; s.hp = 4; s.arrows = []; c.hurtT = 0
        Object.assign(s.player, { x: c.x, y: c.y - 1, vy: 6 })
        n++
        await wait(120)
      }
      out.stomps[name] = n
    }
    const s = play('..P\u0231')
    s.grid[11][7] = s.grid[11][8] = '.' // a hole
    s.grid[10][12] = 's'
    s.hurtT = 99
    await watch(s, 4000, 16)
    out.advanced = { x: s.critters[0].x, gone: s.critters[0].gone }
    BDGame.showMenu()
    return out
  })
  expect(got.hurts).toEqual({ bad: true, normal: true, advanced: true, drone: true })
  expect(got.lasers).toEqual({ bad: false, normal: false, advanced: true, drone: true })
  expect(got.stomps).toEqual({ bad: 1, normal: 2, advanced: 3, drone: 1 })
  expect(got.advanced.gone).toBe(false)
  expect(got.advanced.x).toBeGreaterThan(12.9)
})

test('The Stamper squashes you and bad bots, you can wait and get by, and the belt carries you', async ({ page }, info) => {
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const play = (extra = '') => {
      const rows = Array.from({ length: 12 }, () => '.'.repeat(40))
      rows[11] = 'gggg' + '\u0234'.repeat(16) + 'g'.repeat(20)
      rows[10] = ('..P' + extra).padEnd(40, '.')
      rows[6] = '.'.repeat(10) + '\u0233\u0233' + '.'.repeat(28)
      BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
      window.testGame.p.setFree(true)
      return window.testGame.s
    }
    const until = async (ok, ms = 7000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await wait(8); return ok() }
    const part = (s) => s.time % 3.1
    const out = {}
    let s = play()
    await until(() => s.state === 'run' && s.player.onGround)
    s.player.x = 5
    const x0 = s.player.x
    await wait(600)
    out.carried = s.player.x - x0
    // under it as it slams
    await until(() => part(s) > 0.2 && part(s) < 0.5)
    await until(() => { if (part(s) < 1.95 && s.state === 'run') s.player.x = 10.3; return s.state === 'dead' }, 3000)
    out.squashed = s.deathKind
    // waiting for it to go up, then through
    s = play()
    await until(() => s.state === 'run' && s.player.onGround)
    await until(() => { if (part(s) > 0.15 && part(s) < 0.4) return true; s.player.x = 8.5; return false })
    await until(() => { s.player.x += 0.05; return s.player.x > 13 })
    out.through = s.state
    // a bad bot under it
    s = play('......\u022f\u022e')
    await until(() => s.state === 'run')
    const [bad, nice] = s.critters
    await until(() => { s.player.x = 5; s.hurtT = 9; for (const c of [bad, nice]) { c.awake = true; if (!c.gone) c.x = 10.1 } return bad.gone })
    out.bots = [bad.gone, nice.gone]
    BDGame.showMenu()
    return out
  })
  expect(got.carried).toBeGreaterThan(0.8)
  expect(got).toMatchObject({ squashed: 'squash', through: 'run', bots: [true, false] })
})

test('The Giant robot: wakes, stays put, shoots, punches, shuts the way on, and S or the Sword button hurts it only when it is down', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const until = async (ok, ms = 9000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await wait(8); return !!ok() }
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(60))
    rows[10] = '..P' + '.'.repeat(17) + '\u0235' + '.'.repeat(39)
    const play = () => { BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false); return window.testGame.s }
    const out = {}
    let s = play(), c = s.critters[0]
    await until(() => s.state === 'run')
    s.player.x = 5
    await wait(200)
    out.asleep = !c.boss
    // standing still, it gets you
    await until(() => { if (s.state === 'run') s.player.x = Math.max(s.player.x, 13); return !!c.boss })
    out.free = s.free
    const seen = new Set()
    let waves = 0, low = 0, high = 0
    await until(() => {
      Object.assign(s.player, { x: 13, y: 3, vy: 0 }) // (up out of the way, to watch it)
      seen.add(c.boss.stage)
      waves = Math.max(waves, c.boss.waves.length)
      for (const a of s.arrows) if (a.y > 10) low++; else high++
      return c.boss.stage === 'punch' && c.boss.waves.length
    }, 14000)
    out.seen = [...seen]
    out.stays = Math.abs(c.x - 18.5) < 0.01
    out.attacks = [waves > 0, low > 0, high > 0]
    out.low = c.h
    s.player.x = 45
    await wait(60)
    out.shut = s.player.x < 32
    const btn = document.querySelector('.sword-btn')
    const click = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true }))
    const tap = () => btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }))
    const by = () => { Object.assign(s.player, { x: c.x - 1.4, y: 10.1, vy: 0 }); s.hurtT = 9; s.hp = 4 }
    // standing up: clang, it takes nothing off
    c.boss.t = 0
    await until(() => c.boss.stage === 'shoot')
    by(); click(); await wait(100)
    out.standing = c.boss.hp
    out.button = [btn.style.display !== 'none', btn.classList.contains('green')]
    await wait(350)
    c.boss.stage = 'shoot'; c.boss.t = 0
    await until(() => c.boss.stage === 'punch')
    // down, but too far away: a miss
    Object.assign(s.player, { x: c.x - 5, y: 10.1, vy: 0 }); s.hurtT = 9; click(); await wait(50)
    out.far = c.boss.hp
    await wait(350)
    by(); click(); await wait(50)
    out.hit = c.boss.hp
    click(); await wait(20)
    out.tooSoon = c.boss.hp
    await wait(350)
    by(); tap(); await wait(50)
    out.tapped = c.boss.hp
    out.green = btn.classList.contains('green')
    await until(() => { if (c.gone) return true; if (c.boss.stage !== 'punch') { c.boss.stage = 'shoot'; c.boss.t = 0 } c.boss.t = Math.min(c.boss.t, 3); by(); click(); return c.gone }, 25000)
    out.beaten = c.gone
    await wait(80)
    out.hidden = btn.style.display === 'none'
    out.state = s.state
    s.player.x = 40
    await wait(60)
    out.open = s.player.x > 35
    // and it really can hurt you
    s = play(); c = s.critters[0]
    await until(() => s.state === 'run')
    s.player.x = 13
    await until(() => !!c.boss)
    const hp = s.hp
    out.hurts = await until(() => { if (s.state === 'run') s.player.x = 13; return s.hp < hp }, 6000)
    BDGame.showMenu()
    return out
  })
  expect(got).toEqual({ asleep: true, free: true, seen: ['shoot', 'punch'], stays: true, attacks: [true, true, true], low: 1.9, shut: true,
    standing: 100, far: 100, hit: 96, tooSoon: 96, tapped: 92, button: [true, false], green: true, hidden: true, beaten: true, state: 'run', open: true, hurts: true })
})

test('The Mega cat boss: wakes, throws yarn, rains fish, naps, only the nap hurts it, and at 0 health you tame it', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const until = async (ok, ms = 9000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await wait(8); return !!ok() }
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(60))
    rows[10] = '..P' + '.'.repeat(17) + '\u0236' + '.'.repeat(39)
    const play = () => { BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false); return window.testGame.s }
    const swing = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true }))
    const out = {}
    let s = play(), c = s.critters[0]
    await until(() => s.state === 'run')
    s.player.x = 5
    await wait(200)
    out.asleep = !c.boss
    await until(() => { s.player.x = Math.max(s.player.x, 14); return !!c.boss })
    const seen = new Set(), at = c.x
    let rolls = 0, hops = 0, marks = 0
    await until(() => {
      Object.assign(s.player, { x: 14, y: 3, vy: 0 })
      seen.add(c.boss.stage)
      for (const y of c.boss.yarn) if (y.hops) hops++; else rolls++
      marks += c.boss.fish.length
      return c.boss.stage === 'nap'
    }, 14000)
    out.seen = [...seen]
    out.attacks = [rolls > 0, hops > 0, marks > 0]
    out.stays = c.x === at
    s.player.x = 45
    await wait(60)
    out.shut = s.player.x < 32
    const by = () => { Object.assign(s.player, { x: c.x - 1.4, y: 10.1, vy: 0 }); s.hurtT = 9; s.hp = 4 }
    c.boss.stage = 'yarn'; c.boss.open = false; c.boss.t = 3
    by(); swing(); await wait(60)
    out.awake = c.boss.hp
    await wait(350)
    c.boss.stage = 'fish'; c.boss.t = 0
    await until(() => c.boss.stage === 'nap')
    by(); swing(); await wait(60)
    out.nap = c.boss.hp
    await until(() => { if (c.tame) return true; if (!c.boss.open) { c.boss.stage = 'fish'; c.boss.t = 0 } by(); swing(); return !!c.tame }, 30000)
    out.tamed = !!c.tame && !c.gone && !c.boss
    out.pet = JSON.parse(localStorage.blockdash_pets_v1).owned
    s.player.x = 40
    await wait(60)
    out.open = s.player.x > 35
    out.follows = await until(() => { s.player.x = 40; return Math.abs(c.x - 40) < 2.5 && c.w < 1.2 }, 5000)
    const well = s.hp
    s.hurtT = 0
    await wait(500)
    out.gentle = s.hp === well
    s = play(); c = s.critters[0]
    await until(() => s.state === 'run')
    s.player.x = 14
    await until(() => !!c.boss)
    const hp = s.hp
    out.hurts = await until(() => { if (s.state === 'run') s.player.x = 14; return s.hp < hp }, 8000)
    BDGame.showMenu()
    return out
  })
  expect(got).toEqual({ asleep: true, seen: ['yarn', 'fish', 'nap'], attacks: [true, true, true], stays: true, shut: true,
    awake: 100, nap: 96, tamed: true, pet: ['petMegaCat'], open: true, follows: true, gentle: true, hurts: true })
})

test('The Mega cat block is a mega block like the others: in the Mega tab, solid, and purple', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 })
  await page.goto(home)
  await page.evaluate(() => { const m = BDArt.MEGA['\u01b7']; localStorage.setItem('blockdash_packs', '["cats"]'); if (m !== '\u011c') throw new Error('wrong letter') })
  await page.goto(home + '?edit')
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Tap check', rows }]); BDGame.showMenu() }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('mega cat')
  await expect(page.getByText(/^(🔒 )?Mega cat block$/).filter({ visible: true }).first()).toBeVisible()
  await expect(page.getByText('Mega cat boss', { exact: true }).filter({ visible: true }).first()).toBeVisible()
  await page.screenshot({ path: test.info().outputPath('megacats.png') })
  const px = await page.evaluate(() => BDArt.getPixels('\u011c').px)
  expect(px).toContain('#7b2fbe')
  expect(px).not.toContain('#ff9800')
})

test('Far Away blocks: nine signs in the Level Maker, all different and solid, and their names keep the secret', async ({ page }, info) => {
  await page.setViewportSize({ width: 1300, height: 1300 })
  await page.goto(home)
  await page.goto(home + '?edit')
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Tap check', rows }]); BDGame.showMenu() }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('far away')
  const names = page.getByText(/^Far Away \w+$/).filter({ visible: true })
  await expect(names).toHaveCount(9)
  for (const n of await names.allTextContents()) expect(n).not.toMatch(/ [A-I]$/i)
  await names.first().click()
  await page.locator('#editor-canvas').evaluate((c) => {
    const r = c.getBoundingClientRect()
    c.setPointerCapture = () => {}
    for (const type of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: r.left + 3.5 * r.width / 40, clientY: r.top + 8.5 * r.height / 12
    }))
  })
  await expect.poll(() => page.evaluate(() => BDGame.loadLevels()[0].rows[8][3])).toBe('\u0237')
  await page.screenshot({ path: info.outputPath('faraway.png') })
  await playCreative(page)
  const got = await page.evaluate(() => {
    const { s, p } = window.testGame, keys = Array.from({ length: 9 }, (_, i) => String.fromCharCode(0x237 + i))
    keys.forEach((k, i) => { s.grid[8][5 + i] = k })
    return { solid: keys.every((_, i) => p.solidAt(5 + i, 8)), looks: new Set(keys.map((k) => JSON.stringify(BDArt.getPixels(k).px))).size }
  })
  expect(got).toEqual({ solid: true, looks: 9 })
  await page.waitForTimeout(200)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('faraway-play.png') })
})

test('World map: the box moves into More, a land opens, you pick its levels, and Back and Main Island go back', async ({ page }, info) => {
  await page.setViewportSize({ width: 1200, height: 1000 })
  await page.goto(home)
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Cat one', rows }, { name: 'Not a cat', rows }]); BDGame.showMenu() }, flat())
  const bar = page.locator('.menu-tabs').first(), more = page.locator('.menu-more')
  await expect(bar).not.toContainText(/Mystery Box/i)
  await bar.getByRole('button', { name: 'More' }).click()
  await expect(more).toContainText(/Mystery Box/i)
  // his planet, with an arrow on each side to go to the next world
  await bar.getByRole('button', { name: 'World' }).click()
  await expect(page.locator('.planets h2')).toHaveText('Dashlandia')
  await page.screenshot({ path: info.outputPath('planets.png') })
  await page.getByRole('button', { name: 'Next world' }).click()
  await expect(page.locator('.planets h2')).toHaveText('World 2')
  await page.screenshot({ path: info.outputPath('planets-next.png') })
  await page.getByRole('button', { name: 'Go to World 2' }).click() // its map: nothing to play yet
  await expect(page.locator('.nus-map')).toBeVisible()
  await page.getByRole('button', { name: '← Back' }).click()
  await expect(page.locator('.planets h2')).toHaveText('World 2')
  await page.getByRole('button', { name: 'World before' }).click()
  await page.getByRole('button', { name: 'Go to Dashlandia' }).click()
  await page.waitForTimeout(300)
  await page.screenshot({ path: info.outputPath('world.png') })
  await page.getByRole('button', { name: 'Happy Cat Land' }).click()
  await expect(page.getByText('No levels here yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Pick levels' }).click()
  await page.getByRole('button', { name: '+ Cat one' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.locator('.level-card')).toHaveCount(1)
  await expect(page.locator('.level-card')).toContainText('Cat one')
  await page.waitForTimeout(400)
  await page.screenshot({ path: info.outputPath('land.png') })
  expect(await page.evaluate(() => BDGame.loadLevels().map((l) => l.name))).toEqual(['Cat one', 'Not a cat'])
  await page.locator('.level-card button').first().click()
  await expect(page.locator('#play-canvas')).toBeVisible()
  await page.evaluate(() => BDGame.showMenu())
  await expect(page.locator('.world-top')).toContainText('Happy Cat Land')
  await page.getByRole('button', { name: '← Back' }).click()
  await expect(page.locator('.world-map')).toBeVisible()
  // Techno City has official levels 11 to 15 for everybody, locked like on Main Island, then your picks
  await page.getByRole('button', { name: 'Techno City' }).click()
  const cards = page.locator('.level-card')
  await expect(cards).toHaveCount(5)
  await expect(page.locator('.level-card.group-locked')).toHaveCount(5)
  await expect(page.getByText(/to open levels 11 to 15/)).toBeVisible()
  await page.evaluate(() => {
    const old = { nether: 'in to the nether', glitch: 'glich', 'mooshroom-glitch': 'moshroom glich' }
    localStorage.blockdash_best_v1 = JSON.stringify(Object.fromEntries(BDGame.builtinLevels().slice(0, 10).map((l) => ['b:' + (old[l.statId] || l.name), 1])))
    const lab = BDGame.builtinLevels()[11]
    BDGame.saveLevels([...BDGame.loadLevels(), { name: 'my lab copy', rows: lab.rows }])
    BDGame.showMenu()
  })
  await expect(page.locator('.level-card.group-locked')).toHaveCount(0)
  await page.getByRole('button', { name: 'Pick levels' }).click()
  await page.getByRole('button', { name: '+ Not a cat' }).click()
  await page.getByRole('button', { name: '+ my lab copy' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(cards).toHaveCount(6) // (the copy is the same as the official one, so it's shown once)
  await expect(cards.first()).toContainText('technology Temple')
  await expect(cards.last()).toContainText('Not a cat')
  await page.waitForTimeout(600)
  await page.screenshot({ path: info.outputPath('techno.png'), fullPage: true })
  await cards.first().getByRole('button').click()
  await expect(page.locator('#play-canvas')).toBeVisible()
  await page.evaluate(() => BDGame.showMenu())
  await page.getByRole('button', { name: '← Back' }).click()
  // Glitchy Land has levels 6 to 10, open here as 1 to 5 are beaten
  await page.getByRole('button', { name: 'Glitchy Land' }).click()
  await expect(cards).toHaveCount(5)
  await expect(cards.first()).toContainText('mooshroom glitch')
  await expect(cards.last()).toContainText('the code')
  await expect(page.locator('.level-card.group-locked')).toHaveCount(0)
  await page.getByRole('button', { name: 'Main Island' }).click()
  await expect(page.locator('.world-map')).toHaveCount(0)
  await expect(page.locator('.menu-cols')).toBeVisible()
})

test('Levels 11 to 15: locked until 6 to 10 are beaten, and all five open and play', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto(home)
  const names = await page.evaluate(() => BDGame.builtinLevels().map((l) => l.name))
  expect(names.length).toBe(15)
  const beat = (n) => page.evaluate((n) => { const old = { nether: 'in to the nether', glitch: 'glich', 'mooshroom-glitch': 'moshroom glich', 'technology-temple': 'tecnolegy Temple', 'secret-reveld': 'secret reveld' } /* renamed levels keep their old score names */; localStorage.blockdash_best_v1 = JSON.stringify(Object.fromEntries(BDGame.builtinLevels().slice(0, n).map((l) => ['b:' + (old[l.statId] || l.name), 1]))); BDGame.showMenu() }, n)
  await beat(9)
  await expect(page.getByText(/Beat levels 6 to 10 to open levels 11 to 15/)).toBeVisible()
  await beat(10)
  await expect(page.getByText(/to open levels 11 to 15/)).toHaveCount(0)
  await page.waitForTimeout(1500)
  await page.locator('.level-card', { hasText: 'secret revealed' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('group.png') })
  await page.evaluate(() => {
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (!p.offPage) window.testGame = { s, p }; return original(s, p, b) }
  })
  for (let i = 10; i < 15; i++) {
    const at = await page.evaluate(async (i) => {
      window.testGame = null
      const lvl = BDGame.builtinLevels()[i]
      BDGame.showPlay(lvl, BDGame.showMenu, false)
      const end = performance.now() + 4000
      while (!(window.testGame && testGame.p.level.name === lvl.name && testGame.s.state === 'run') && performance.now() < end) await new Promise((r) => setTimeout(r, 20))
      await new Promise((r) => setTimeout(r, 500))
      return [testGame.p.level.name, testGame.s.state, testGame.s.grid.length, testGame.s.width]
    }, i)
    expect(at[0]).toBe(names[i])
    expect(at[1]).toBe('run')
    await page.locator('#play-canvas').screenshot({ path: info.outputPath('level' + (i + 1) + '.png') })
  }
})

test('A save point in a boss fight still saves, and Free move stays on until the boss is beaten', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  const got = await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const until = async (ok, ms = 9000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await wait(8); return !!ok() }
    const out = {}
    for (const [name, ch, at, near] of [['vacuum', '\u01c0', 45, 32], ['cat', '\u0236', 20, 14], ['robot', '\u0235', 20, 13]]) {
      const rows = Array.from({ length: 16 }, (_, y) => (y === 15 ? 'g' : '.').repeat(60))
      rows[14] = '..P' + '.'.repeat(at - 3) + ch + '.'.repeat(59 - at) // (the vacuum comes for you from 30 blocks away)
      BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
      const s = window.testGame.s, p = window.testGame.p, boss = () => s.critters.find((c) => c.boss && !c.gone)
      await until(() => s.state === 'run')
      const save = async () => { // up in the air, out of the way
        const x = Math.floor(s.player.x), y = 6
        s.checkpoint = null
        s.grid[y][x] = 'C'
        await until(() => { Object.assign(s.player, { y, vy: 0 }); return !!s.checkpoint })
      }
      const r = out[name] = {}
      p.setFree(true)
      await save()
      r.before = s.free // no boss awake: it ends, like always
      await until(() => { s.player.x = Math.max(s.player.x, near); return !!boss() })
      await save()
      const c = boss()
      r.fight = [!!s.checkpoint, !!c, s.free]
      r.after = c && c.boss.free // what it goes back to once you win
      p.reset(false)
      await until(() => s.state === 'run')
      r.back = s.critters.some((k) => k.kind === c.kind && !k.gone) // the boss is there again if you lose
    }
    return out
  })
  const want = { before: false, fight: [true, true, true], after: false, back: true }
  expect(got).toEqual({ vacuum: want, cat: want, robot: want })
})

test('The end of the world: beating the last level of all makes the cat say bye, plays the movie once, wins three capes, and you can wear one', async ({ page }, info) => {
  test.setTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_TITLE = true
    BDCatFriend.meet() // it only says bye if you've met it
    const old = { nether: 'in to the nether', glitch: 'glich', 'mooshroom-glitch': 'moshroom glich', 'technology-temple': 'tecnolegy Temple', 'secret-reveld': 'secret reveld' }
    // everything but the tower and level 1
    localStorage.blockdash_best_v1 = JSON.stringify(Object.fromEntries(BDGame.builtinLevels().filter((l, i) => l.statId !== 'the-tower' && i).map((l) => ['b:' + (old[l.statId] || l.name), 1])))
    const physics = window.BDPlayPhysics, movie = window.BDWorldEnd.play
    window.BDPlayPhysics = (s, p, b) => { if (!p.offPage) window.testGame = { s, p }; return physics(s, p, b) }
    window.BDWorldEnd.play = (o, done) => (window.testMovie = movie(o, done))
    window.winLevel = async (statId) => {
      window.testGame = null
      BDGame.showPlay(BDGame.builtinLevels().find((l) => l.statId === statId), BDGame.showMenu, false)
      while (!(window.testGame && testGame.s.state === 'run')) await new Promise((r) => setTimeout(r, 20))
      testGame.p.win()
    }
  })
  const movie = page.locator('.world-end')
  await page.evaluate(() => winLevel('the-tower')) // all of Techno City, but level 1 is still to beat
  await page.waitForTimeout(1300)
  const bye = page.locator('.cat-bye')
  await expect(movie).toHaveCount(0)
  await expect(bye).toHaveCount(0)
  await page.evaluate(() => winLevel(BDGame.builtinLevels()[0].statId))
  await expect(bye).toBeVisible()
  await bye.getByRole('button', { name: 'Skip' }).click()
  await expect(movie).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click() // to the prizes, not past them
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
  await page.waitForTimeout(300)
  await page.screenshot({ path: info.outputPath('complete.png') })
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(movie).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.blockdash_capes_v1))).toEqual({ got: ['lightyear', 'dashworld', 'explorer'], worn: 'lightyear' })
  await page.evaluate(() => winLevel('the-tower')) // only once
  await page.waitForTimeout(1300)
  await expect(movie).toHaveCount(0)
  await expect(bye).toHaveCount(0)
  // see it again from the World map
  await page.evaluate(() => BDGame.showMenu())
  await page.locator('.menu-tabs').first().getByRole('button', { name: 'World' }).click()
  await page.getByRole('button', { name: 'Go to Dashlandia' }).click()
  await page.screenshot({ path: info.outputPath('map.png') })
  await page.getByRole('button', { name: /World complete/ }).click()
  await expect(bye).toBeVisible()
  await bye.getByRole('button', { name: 'Skip' }).click()
  await expect(movie).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  // the Me page
  await page.evaluate(() => BDGame.showMenu())
  await page.locator('.menu-tabs').first().getByRole('button', { name: 'Me', exact: true }).click()
  await page.getByRole('button', { name: 'Explorer cape' }).click()
  await expect(page.getByRole('button', { name: 'Explorer cape' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => BDCapes.worn().key)).toBe('explorer')
  await page.getByRole('button', { name: 'No cape' }).click()
  expect(await page.evaluate(() => BDCapes.worn())).toBe(null)
  expect(errors).toEqual([])
})

test('The cat friend follows you only once you touch its block, and you can talk to it', async ({ page }, info) => {
  test.setTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_TITLE = true
    const physics = window.BDPlayPhysics
    // the game on the page, not one of the menu's little level pictures being drawn
    const games = []
    window.BDPlayPhysics = (s, p, b) => { games.push({ s, p }); return physics(s, p, b) }
    Object.defineProperty(window, 'testGame', { get: () => games.find((g) => g.p.canvas && g.p.canvas.isConnected) })
    window.start = async (level) => {
      BDGame.showPlay(level, BDGame.showMenu, false)
      while (!(window.testGame && testGame.s.state === 'run')) await new Promise((r) => setTimeout(r, 20))
    }
  })
  const talk = page.locator('.cat-talk')
  // no cat in a level without its block, official ones too
  await page.evaluate(() => start(BDGame.builtinLevels()[0]))
  await expect(page.locator('.talk-btn')).toHaveCount(0)
  await page.evaluate((rows) => {
    rows[10] = '..P..\u0240' + '.'.repeat(34)
    return start({ name: 'cat', rows, notes: { '5,10': 'Meow!\nHello\nHi there!' } })
  }, flat())
  await expect(page.locator('.talk-btn')).toBeVisible()
  await page.waitForFunction(() => testGame.s.state === 'run' && testGame.s.time > 0.3) // (nobody's steering, so it dies now and then)
  await page.keyboard.press('t')
  await expect(talk).toBeVisible()
  const time = await page.evaluate(() => testGame.s.time)
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => testGame.s.time)).toBe(time) // the game waits
  const said = await talk.locator('p').innerText()
  await page.screenshot({ path: info.outputPath('talk.png') })
  await page.keyboard.press('1')
  await expect(talk.locator('p')).not.toHaveText(said)
  await talk.getByRole('button', { name: 'Keep playing' }).click()
  await expect(talk).toHaveCount(0)
  await page.waitForFunction((was) => testGame.s.time !== was, time) // and goes on
  // no bye at the end of a group, only when the whole world is beaten
  const bye = page.locator('.cat-bye')
  await page.evaluate(() => start(BDGame.builtinLevels()[4]).then(() => testGame.p.win()))
  await page.waitForTimeout(1200)
  await expect(bye).toHaveCount(0)
  // not in your own levels
  await page.evaluate((rows) => start({ name: 'mine', rows }), flat())
  await expect(page.locator('.talk-btn')).toHaveCount(0)
  expect(errors).toEqual([])
})

// ---- on a phone held sideways ----
const phone = async (browser, asked = '') => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await page.goto(home + asked)
  await page.evaluate(() => {
    window.BD_NO_TITLE = true
    const physics = window.BDPlayPhysics, games = []
    window.BDPlayPhysics = (s, p, b) => { games.push({ s, p }); return physics(s, p, b) }
    Object.defineProperty(window, 'testGame', { get: () => games.find((g) => g.p.canvas && g.p.canvas.isConnected) })
    window.start = async (i) => {
      BDGame.showPlay(BDGame.builtinLevels()[i], BDGame.showMenu, false)
      while (!(window.testGame && testGame.s.state === 'run')) await new Promise((r) => setTimeout(r, 20))
    }
  })
  return page
}

test('Phone: full screen stays on from one level to the next', async ({ browser }) => {
  const page = await phone(browser)
  await page.evaluate(() => { document.body.addEventListener('click', () => start(0), { once: true }) })
  await page.touchscreen.tap(20, 380)
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await page.evaluate(() => { testGame.p.stop(); return start(1) }) // what Next level does
  await page.waitForTimeout(900)
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await page.evaluate(() => { testGame.p.stop(); BDGame.showMenu() })
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false)
  await page.context().close()
})

test('Phone: ◀ and ▶ are big, on opposite sides, and the boss arena is between them', async ({ browser }) => {
  const page = await phone(browser)
  await page.evaluate(async () => {
    await start(4)
    testGame.s.introSeen = true
    testGame.p.enterBoss(0, 0)
  })
  await page.waitForTimeout(300)
  const at = await page.evaluate(() => {
    const r = document.querySelector('#play-canvas').getBoundingClientRect(), s = testGame.s
    const k = 45 * r.height / 540, [a, b] = [...document.querySelectorAll('.move-btn')].map((e) => e.getBoundingClientRect())
    return { block: k, from: r.left - s.camX * k, to: r.left + (s.width - s.camX) * k, a: [a.left, a.right], b: [b.left, b.right], wide: innerWidth }
  })
  expect(at.a[1] - at.a[0]).toBeGreaterThan(75)
  expect(at.a[0]).toBeLessThan(12)
  expect(at.b[1]).toBeGreaterThan(at.wide - 12)
  // they never cover a whole block of the arena
  expect(at.a[1] - at.from).toBeLessThan(at.block)
  expect(at.to - at.b[0]).toBeLessThan(at.block)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 345 }] : [] })
  const going = () => page.evaluate(() => [testGame.s.moveL, testGame.s.moveR])
  await touch('touchStart', 37)
  expect(await going()).toEqual([true, false])
  await touch('touchMove', 800)
  expect(await going()).toEqual([false, true])
  await touch('touchEnd')
  expect(await going()).toEqual([false, false])
  await page.context().close()
})

test('Phone: jumping while you steer: slide up on the arrow or tap the pad above one, and turning round is instant', async ({ browser }) => {
  const page = await phone(browser)
  await page.evaluate(async () => {
    await start(4); testGame.s.introSeen = true; testGame.p.enterBoss(0, 0)
    window.calm = () => { const s = testGame.s; s.boss.stage = 1; s.boss.t = 99; s.player.x = 7; window.jumps = 0 }
    let was = 0
    setInterval(() => { const vy = testGame.s.player.vy; if (vy < -5 && was >= -5) window.jumps++; was = vy }, 4)
  })
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([id, x, y = 345]) => ({ id, x, y })) })
  const now = () => page.evaluate(() => [testGame.s.moveL, testGame.s.moveR, window.jumps, testGame.s.holding])
  await page.waitForTimeout(400)
  // a thumb on each: the newest wins at once, with no jump
  await page.evaluate(() => calm())
  await touch('touchStart', [1, 800])
  expect(await now()).toEqual([false, true, 0, false])
  await touch('touchStart', [1, 800], [2, 40])
  expect(await now()).toEqual([true, false, 0, false])
  await touch('touchEnd', [2, 40])
  expect(await now()).toEqual([false, true, 0, false])
  // still going right: tap the pad above ◀
  const pad = await page.locator('.jump-pad').first().boundingBox()
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  await touch('touchStart', [1, 800], [2, pad.x + 40, pad.y + 20])
  await expect.poll(now).toEqual([false, true, 1, true])
  await touch('touchEnd')
  expect((await now()).slice(0, 2)).toEqual([false, false])
  // one thumb: hold ◀, slide up
  await page.waitForTimeout(900)
  await page.evaluate(() => calm())
  await touch('touchStart', [1, 40, 360])
  await page.waitForTimeout(50)
  expect((await now())[2]).toBe(0)
  await touch('touchMove', [1, 40, 345])
  await touch('touchMove', [1, 40, 325])
  await expect.poll(async () => (await now()).slice(0, 3)).toEqual([true, false, 1])
  await touch('touchEnd')
  await expect.poll(async () => (await now())[3]).toBe(false)
  await page.context().close()
})

test('A boss level reminds you about a sword and a shield first, only when you can do something about it', async ({ browser }) => {
  const page = await phone(browser)
  const open = (bag, atHome = false) => page.evaluate(([bag, atHome]) => {
    window.BD_NO_TITLE = false
    localStorage.blockdash_bag_v1 = JSON.stringify(bag)
    localStorage.blockdash_sword_home = atHome ? '1' : '0'
    if (window.testGame) testGame.p.stop()
    BDGame.showPlay({ ...BDGame.builtinLevels()[4], name: 'boss ' + Math.random() }, BDGame.showMenu, false)
  }, [bag, atHome])
  const box = page.locator('.gear-ask')
  await open({ coins: 40 }); await expect(box).toHaveCount(0)
  await open({ coins: 500, sword: 1, shields: 1 }); await expect(box).toHaveCount(0)
  await open({ coins: 200, sword: 1 }); await expect(box.locator('.gear-line')).toHaveText([/no shield/]) // a sword already: only the shield
  await open({ coins: 100 }); await expect(box.locator('.gear-line')).toHaveText([/no sword/, /no shield/])
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => testGame.s.time)).toBe(0) // the level waits
  const card = await box.locator('.overlay-msg').boundingBox()
  expect(card.y >= 0 && card.y + card.height <= 390).toBe(true)
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  await page.getByRole('button', { name: 'Fight anyway' }).tap()
  await expect(box).toHaveCount(0)
  await page.touchscreen.tap(400, 200) // skips the level's name
  await expect.poll(() => page.evaluate(() => testGame.s.time)).toBeGreaterThan(0)
  await open({ coins: 0, sword: 2 }, true); await page.getByRole('button', { name: 'Take my sword' }).tap()
  await expect(box).toHaveCount(0)
  expect(await page.evaluate(() => [localStorage.blockdash_sword_home, !!document.querySelector('#play-canvas')])).toEqual(['0', true])
  await open({ coins: 100 }); await page.getByRole('button', { name: 'Go to the Shop' }).tap()
  await expect(page.getByText('Stone sword', { exact: true })).toBeVisible()
  await page.context().close()
})

test('Other ways to steer: ?tilt, ?stick and ?follow', async ({ browser }) => {
  for (const way of ['tilt', 'stick', 'follow']) {
    const page = await phone(browser, '?' + way)
    await page.evaluate(async () => { await start(4); testGame.s.introSeen = true; testGame.p.enterBoss(0, 0); testGame.s.player.x = 10 })
    await page.waitForTimeout(200)
    await expect(page.locator('.move-btn').first()).toBeHidden()
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, x, y = 300) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] })
    const tilt = (beta) => page.evaluate((beta) => { Object.defineProperty(screen.orientation, 'angle', { value: 90, configurable: true }); window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma: 0 })) }, beta)
    const going = () => page.evaluate(() => [testGame.s.moveL, testGame.s.moveR])
    const goes = (want) => expect.poll(going, way).toEqual(want)
    if (way === 'tilt') {
      await tilt(15); await goes([false, true])
      await tilt(5); await page.waitForTimeout(80); await goes([false, true]) // still going, until it's nearly level
      await tilt(-15); await goes([true, false])
      await tilt(1); await goes([false, false])
    } else if (way === 'stick') {
      await touch('touchStart', 200); await touch('touchMove', 240); await goes([false, true])
      await touch('touchMove', 190); await goes([true, false])
      await touch('touchEnd'); await goes([false, false])
    } else {
      await touch('touchStart', 800); await goes([false, true])
      await touch('touchMove', 60); await goes([true, false])
      await touch('touchEnd'); await goes([false, false])
    }
    await page.evaluate(() => { testGame.s.hp = 4; window.jumped = false; const t = setInterval(() => { if (testGame.s.player.vy < -5) { window.jumped = true; clearInterval(t) } }, 5) })
    await touch('touchStart', 700); await page.waitForTimeout(60); await touch('touchEnd') // a quick tap on the right jumps in all of them
    await expect.poll(() => page.evaluate(() => window.jumped), way).toBe(true)
    await page.context().close()
  }
})

test('Phone: Cool cat Creative has a Fly button, and nothing covers the player or another button', async ({ browser }) => {
  const page = await phone(browser)
  await page.evaluate(() => { localStorage.blockdash_creative_v1 = JSON.stringify({ on: true, unlocked: true }); return start(1) })
  await expect(page.locator('.fly-btn')).toBeVisible()
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.creative-bar, .phone-pad button, .pause-btn')].map((e) => e.getBoundingClientRect())
    .filter((r) => r.width).map((r) => [r.left, r.top, r.right, r.bottom]))
  const me = await page.evaluate(() => { const s = testGame.s, k = 390 / 540 * 45; return [(s.player.x - s.camX) * k, s.player.y * k, (s.player.x - s.camX + 0.7) * k, (s.player.y + 0.9) * k] })
  for (const [i, a] of boxes.entries()) {
    expect(a[0] >= 0 && a[2] <= 844 && a[3] <= 390).toBe(true)
    for (const b of [...boxes.slice(i + 1), me]) expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).toBe(false)
  }
  const y = await page.evaluate(() => testGame.s.player.y)
  const fly = await page.locator('.fly-btn').boundingBox(), cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fly.x + 30, y: fly.y + 30 }] })
  await expect.poll(() => page.evaluate(() => testGame.s.player.y)).toBeLessThan(y - 1)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.context().close()
})
