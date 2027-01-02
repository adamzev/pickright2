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
    window.BD_NO_LEARN = window.BD_NO_TITLE = true // no title countdown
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

test('Herobrine: eyes in the dark, then the Ender Dragon, the code monster and him, each one a save point', async ({ page }, info) => {
  test.setTimeout(120000)
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  await page.evaluate(() => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(60))
    rows[10] = '..P' + '.'.repeat(17) + '\u0241' + '.'.repeat(30) + 'E' + '.'.repeat(8)
    window.T = {
      wait: (ms) => new Promise((r) => setTimeout(r, ms)),
      until: async (ok, ms = 9000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await T.wait(8); return !!ok() },
      play: () => { BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false); T.s = window.testGame.s; T.p = window.testGame.p },
      c: () => T.s.critters.find((c) => c.kind === '\u0241' && !c.gone),
      stage: () => T.c()?.boss?.stage,
      safe: () => { T.s.hurtT = 9; T.s.hp = 4 },
      swing: () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true })),
      // stands next to it and swings until this part is won
      win: async (part) => T.until(() => {
        const c = T.c()
        if (!c || c.boss.over || c.boss.part !== part) return true
        T.safe()
        if (!c.boss.open) { c.boss.t = Math.min(c.boss.t, 0.05); return false }
        c.boss.t = Math.max(c.boss.t, 1)
        c.boss.hp = Math.min(c.boss.hp, 20) // (four swings instead of twenty-five)
        Object.assign(T.s.player, { x: c.x > 21 ? c.x - 1.4 : c.x + c.w + 0.6, y: 10.1, vy: 0 })
        T.swing()
        return false
      }, 25000),
    }
    T.play()
  })
  const shot = (name) => page.locator('#play-canvas').screenshot({ path: info.outputPath(name + '.png') })
  const see = (stage, ms = 14000) => page.evaluate(([stage, ms]) => T.until(() => { T.safe(); return T.stage() === stage }, ms), [stage, ms])
  // 1: the eyes. A swing does nothing
  expect(await page.evaluate(async () => {
    await T.until(() => T.s.state === 'run')
    const asleep = !T.c().boss
    await T.until(() => { T.s.player.x = Math.max(T.s.player.x, 12.5); return !!T.c().boss })
    await T.wait(2300)
    T.s.player.x = T.c().x - 1.4; T.swing()
    await T.wait(50)
    const r = [asleep, T.s.free, T.stage(), T.c().boss.hp]
    T.s.player.x = 13
    return r
  })).toEqual([true, true, 'eyes', 100])
  await shot('1-eyes')
  // 2: the dragon drops fire, lands and rests
  expect(await see('fly')).toBe(true)
  await page.waitForTimeout(2600)
  await shot('2-dragon')
  expect(await see('drop')).toBe(true)
  await page.evaluate(() => { T.s.player.x = 45 })
  await page.waitForTimeout(80)
  expect(await page.evaluate(() => T.s.player.x < 30)).toBe(true) // the wall
  await page.evaluate(() => { T.s.player.x = 14 })
  expect(await see('rest')).toBe(true)
  await page.waitForTimeout(300)
  await shot('3-dragon-rest')
  expect(await page.evaluate(() => [T.c().boss.waves.length > 0, Math.abs(T.c().y + T.c().h - 11) < 0.01])).toEqual([true, true])
  // the save point: losing now brings you back to the dragon, not the eyes
  expect(await page.evaluate(async () => {
    T.p.reset(false)
    await T.until(() => T.c()?.boss)
    return [T.c().boss.part, T.s.player.x > 9]
  })).toEqual(['dragon', true])
  await page.evaluate(() => T.win('dragon'))
  // 3: the code monster
  expect(await page.evaluate(() => T.c().boss.part)).toBe('code')
  await page.evaluate(() => { T.s.player.x = 14 })
  expect(await see('throw')).toBe(true)
  const lanes = await page.evaluate(async () => {
    const seen = new Set()
    await T.until(() => { T.safe(); for (const n of T.c().boss.nums) seen.add(n.ch); return seen.size === 2 })
    return [...seen].sort()
  })
  expect(lanes).toEqual(['0', '1'])
  await shot('4-code')
  expect(await see('crash')).toBe(true)
  await page.waitForTimeout(900) // (the swords droop and the code falls)
  await shot('5-code-crash')
  await page.evaluate(() => T.win('code'))
  // 4: him
  expect(await page.evaluate(() => T.c().boss.part)).toBe('hero')
  await page.evaluate(() => { T.s.player.x = 16 })
  expect(await see('hunt')).toBe(true)
  expect(await page.evaluate(() => T.until(() => { T.safe(); return T.c().boss.drops.some((d) => d.wait <= 0) }))).toBe(true)
  await shot('6-herobrine')
  expect(await see('tired')).toBe(true)
  await page.waitForTimeout(300)
  await shot('7-tired')
  await page.evaluate(() => T.win('hero'))
  // at 0 he gets away: up he flies, lightning strikes him, and a purple swirl takes him. Nothing hurts you
  const away = (at) => page.evaluate((at) => T.until(() => !T.c() || T.c().boss.age >= at), at)
  expect(await page.evaluate(() => { T.s.hurtT = 0; T.s.hp = 4; T.at = T.c().y; T.s.player.x = Math.max(9, T.c().x - 4); return [T.c().boss.over, T.s.free] })).toEqual([true, true])
  await away(1.1); await shot('8-away-lightning')
  expect(await page.evaluate(() => [T.at - T.c().y > 3, document.querySelector('.sword-btn').style.display])).toEqual([true, 'none'])
  await away(2.9); await shot('9-away-swirl')
  await away(3.6); await shot('10-away-going')
  expect(await page.evaluate(async () => { await T.until(() => !T.c()); return T.s.hp })).toBe(4)
  // beaten: the way is open, and he stays beaten if you lose further on
  expect(await page.evaluate(async () => {
    const r = [!T.c(), T.s.state, T.s.free]
    T.s.player.x = 40
    await T.wait(60)
    r.push(T.s.player.x > 35)
    T.p.reset(false)
    await T.wait(200)
    r.push(!T.c(), T.s.state)
    T.p.reset(true) // but starting over brings him back
    await T.wait(100)
    r.push(!!T.c())
    return r
  })).toEqual([true, 'run', false, true, true, 'run', true])
  // and each part really can hurt you, standing still
  expect(await page.evaluate(async () => {
    const out = {}
    for (const part of ['dragon', 'code', 'hero']) {
      T.play()
      await T.until(() => T.s.state === 'run')
      T.s.heroPart = { '20,10': part }
      await T.until(() => { T.s.player.x = Math.max(T.s.player.x, 14); return !!T.c()?.boss })
      out[part] = await T.until(() => T.s.hp < 4 || T.s.state === 'dead', 14000)
    }
    BDGame.showMenu()
    return out
  })).toEqual({ dragon: true, code: true, hero: true })
})

test('The Down device: touch it to carry it, Enter takes you to the bottom somewhere safe, Enter again takes you back up', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => BDGame.showMenu())
  await page.evaluate(async () => {
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const rows = Array.from({ length: 40 }, () => '.'.repeat(60))
    rows[9] = '..P..\u0242' + '.'.repeat(54)
    rows[10] = 'g'.repeat(60) // the top floor
    rows[25] = '.'.repeat(4) + 's'.repeat(20) + '.'.repeat(36) // one in the middle: it goes through that too
    rows[39] = 'g'.repeat(8) + 'L'.repeat(8) + 'g'.repeat(44) // lava under you at the bottom
    window.T = {
      wait: (ms) => new Promise((r) => setTimeout(r, ms)),
      until: async (ok, ms = 9000) => { const end = performance.now() + ms; while (!ok() && performance.now() < end) await T.wait(8); return !!ok() },
      enter: async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await T.until(() => !T.s.warp) },
      go: (change) => { BDGame.showPlay({ name: 'Tap check', rows: change ? change(rows) : rows }, BDGame.showMenu, false); T.s = window.testGame.s; T.p = window.testGame.p },
    }
    T.go()
    await T.until(() => T.s.state === 'run')
  })
  const { x, ...got } = await page.evaluate(async () => {
    const s = T.s, out = {}
    await T.enter()
    out.none = [!!s.device, s.player.y < 11]
    await T.until(() => !!s.device)
    out.held = [!!s.device, s.grid[9][5]]
    await T.until(() => s.player.x > 9)
    const x = s.player.x
    await T.enter()
    out.down = [s.state, s.player.y > 37, Math.abs(s.player.x - x) < 12, s.camY > 20, s.grid[39][Math.floor(s.player.x + 0.35)]]
    await T.wait(700) // (it runs on, and there's no lava just ahead)
    out.lives = s.state
    return { ...out, x }
  })
  expect(got).toEqual({ none: [false, true], held: [true, '.'], down: ['run', true, true, true, 'g'], lives: 'run' })
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('down.png') })
  expect(await page.evaluate(async (x) => {
    const s = T.s
    await T.enter()
    const out = [s.state, s.player.y < 11, Math.abs(s.player.x - x) < 2, s.camY < 8]
    await T.wait(100)
    return [...out, s.state]
  }, x)).toEqual(['run', true, true, true, 'run'])
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('up.png') })
  // a save point remembers it, starting over doesn't, and with only lava below you stay put
  expect(await page.evaluate(async () => {
    const s = T.s
    T.p.saveHere(20, 9)
    T.p.reset(false)
    const kept = !!s.device
    T.p.reset(true)
    const fresh = !s.device
    T.go((rows) => rows.map((r, y) => y === 39 ? 'L'.repeat(60) : y === 25 ? '.'.repeat(60) : r))
    await T.until(() => T.s.state === 'run' && T.s.device)
    await T.enter()
    const stays = T.s.player.y < 11 && T.s.state === 'run'
    BDGame.showMenu()
    return [kept, fresh, stays]
  })).toEqual([true, true, true])
})

test('The Down device has a button on a touch screen, only while you carry it', async ({ browser }, info) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.route('**/*', (route) => {
    const file = path.resolve(docs, '.' + decodeURIComponent(new URL(route.request().url()).pathname))
    return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ? route.fulfill({ path: file }) : route.abort()
  })
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; window.BD_NO_LEARN = window.BD_NO_TITLE = true })
  await page.goto(home)
  await playCreative(page)
  await page.evaluate(() => {
    BDGame.showMenu()
    localStorage.blockdash_creative_v1 = JSON.stringify({ on: false, unlocked: true })
    const rows = Array.from({ length: 30 }, (_, y) => (y === 10 || y === 29 ? 'g' : '.').repeat(200))
    rows[9] = '..P.......\u0242' + '.'.repeat(189)
    BDGame.showPlay({ name: 'Tap check', rows }, BDGame.showMenu, false)
  })
  const button = page.locator('.device-btn')
  await expect(button).toBeHidden()
  await expect(button).toBeVisible()
  await expect(button).toHaveText('Down')
  await button.tap()
  await expect(button).toHaveText('Up')
  await page.waitForTimeout(600)
  await page.screenshot({ path: info.outputPath('phone.png') })
  await button.tap()
  await expect(button).toHaveText('Down')
  await context.close()
})

test('Far Away button: pick a code in the Level Maker, click it in play with a mouse or on a phone, and the door lets you by', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1300, height: 1000 })
  await page.goto(home + '?edit')
  const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(40))
  rows[10] = '..P.......\u0243.........\u0244' + '.'.repeat(19)
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Tap check', rows }]); BDGame.showMenu() }, rows)
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('far away button')
  await page.getByText('Far Away button', { exact: true }).filter({ visible: true }).first().click()
  await expect(page.locator('.far-form').first()).toBeVisible()
  await page.locator('#editor-canvas').evaluate((c) => {
    const r = c.getBoundingClientRect()
    c.setPointerCapture = () => {}
    for (const type of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: r.left + 10.5 * r.width / 40, clientY: r.top + 10.5 * r.height / 12
    }))
  })
  for (const n of [6, 2, 4]) await page.locator('.dialog-row .far-sign').nth(n).click()
  await expect.poll(() => page.evaluate(() => BDGame.loadLevels()[0].notes['10,10'])).toBe('735')
  await page.screenshot({ path: info.outputPath('maker.png') })
  await page.evaluate(() => {
    BDGame.showMenu()
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'Tap check') window.testGame = { s, p }; return original(s, p, b) }
  })
  const play = () => page.evaluate((rows) => BDGame.showPlay({ name: 'Tap check', rows, notes: { '10,10': '73' } }, BDGame.showMenu, false), rows)
  const signs = page.locator('.far-code .far-sign')
  await play()
  await expect(signs).toHaveCount(9)
  const at = await page.evaluate(() => testGame.s.player.x)
  await signs.nth(2).click()
  await page.screenshot({ path: info.outputPath('panel.png') })
  await signs.nth(6).click()
  await expect(page.locator('.far-says')).toHaveText('Nope! Try again')
  await expect(page.locator('.far-slot canvas')).toHaveCount(0)
  expect(await page.evaluate(() => testGame.s.player.x)).toBe(at) // the game waits
  await page.keyboard.press('7')
  await page.keyboard.press('3')
  await expect(signs).toHaveCount(0)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('open.png') })
  await expect.poll(() => page.evaluate(() => testGame.s.player.x)).toBeGreaterThan(22) // through the open door
  expect(await page.evaluate(() => testGame.s.state)).toBe('run')
  // leaving without the code: the door stays shut
  await play()
  await expect(signs).toHaveCount(9)
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect.poll(() => page.evaluate(() => testGame.s.state)).toBe('dead')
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

test('Far Away button on a phone on its side: every sign and Leave fit on the screen', async ({ browser }, info) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 740, height: 360 }, serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.route('**/*', (route) => {
    const file = path.resolve(docs, '.' + decodeURIComponent(new URL(route.request().url()).pathname))
    return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ? route.fulfill({ path: file }) : route.abort()
  })
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; window.BD_NO_LEARN = window.BD_NO_TITLE = true })
  await page.goto(home)
  await page.evaluate(() => {
    const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 'g' : '.').repeat(200))
    rows[10] = '..P.......\u0243' + '.'.repeat(189)
    BDGame.showPlay({ name: 'Tap check', rows, notes: { '10,10': '737373737' } }, BDGame.showMenu, false)
  })
  await expect(page.locator('.far-code .far-sign')).toHaveCount(9)
  await page.screenshot({ path: info.outputPath('phone.png') })
  for (const b of await page.locator('.far-code button, .far-code .far-slot').all()) await expect(b).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Leave', exact: true }).tap()
  await expect(page.locator('.far-code')).toHaveCount(0)
  await context.close()
})

test('Far Away blocks: nine signs in the Level Maker, all different and solid, and their names keep the secret', async ({ page }, info) => {
  await page.setViewportSize({ width: 1300, height: 1300 })
  await page.goto(home)
  await page.goto(home + '?edit')
  await page.evaluate((rows) => { BDGame.saveLevels([{ name: 'Tap check', rows }]); BDGame.showMenu() }, flat())
  await page.locator('.my-level button', { hasText: '✏ Edit' }).first().click()
  await page.getByPlaceholder(/Search blocks/).fill('far away')
  const names = page.getByText(/^Far Away (?!button|door)\w+$/).filter({ visible: true })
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
  await bar.getByRole('button', { name: 'World' }).click()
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
    window.BD_NO_LEARN = window.BD_NO_TITLE = true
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

test('The cat friend follows you in official levels, and you can talk to it', async ({ page }, info) => {
  test.setTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_LEARN = window.BD_NO_TITLE = true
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
  await page.evaluate(() => start(BDGame.builtinLevels()[0]))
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

test('Learn to play: linked copies are in My Levels by themselves, open in the Level Maker, and keep the kitty, title words and gear', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.addInitScript(() => { window.BD_NO_LEARN = false })
  const mine = () => page.evaluate(() => BDGame.loadLevels().map((l) => ({ name: l.name, sid: l.sid, statId: l.statId, gear: l.gear, fade: l.fade, kitty: (l.kitty || []).length, tell: (l.tell || []).length })))
  await page.goto(home + '?edit')
  const five = await mine() // and the first versions after them, as alts
  const alts = ['Flat world (alt)', 'Storm coming (alt)', 'Mine entrance (alt)', 'Deep mine (alt)', 'The chest (alt)',
    'Warm Up 1: Flat world', 'Warm Up 2: Storm coming', 'Warm Up 3: Mine entrance', 'Warm Up 4: Deep mine', 'Warm Up 5: The chest'] // and The Warm Up, to try out
  expect(five.map((l) => l.name)).toEqual(['Flat world', 'Storm coming', 'Mine entrance', 'Deep mine', 'The chest', ...alts])
  await expect(page.getByText(/tutorial level 2, the first version$/)).toBeVisible()
  for (const l of five) { expect(l.kitty).toBeGreaterThan(0); expect(l.tell).toBeGreaterThan(0); expect(l.gear).toBe(true); expect(l.fade).toBe(/alt/.test(l.name) ? undefined : { 'Flat world': 0.75, 'Storm coming': 0.5, 'Mine entrance': 0.65, 'Deep mine': 0.65, 'The chest': 0.8, 'Warm Up 1: Flat world': 0.85 }[l.name] ?? { 2: 0.5, 3: 0.65, 4: 0.65, 5: 0.8 }[l.name[8]]); expect(l.statId).toMatch(/^learn-/) }
  await expect(page.getByText(/tutorial level 3$/)).toBeVisible()
  await page.screenshot({ path: info.outputPath('mylevels.png') })
  await page.goto(home + '?edit&learn=mine') // (the old address)
  expect(await mine()).toEqual(five) // not a second time
  for (let i = 0; i < 5; i++) {
    await page.goto(home + '?edit')
    await page.getByRole('button', { name: '✏ Edit' }).nth(i).click()
    await expect(page.locator('canvas').first()).toBeVisible()
    await page.waitForTimeout(400)
    await page.screenshot({ path: info.outputPath('edit' + (i + 1) + '.png') })
    const name = page.locator('input[type=text], input:not([type])').first() // (it saves by itself after a change)
    await name.fill(five[i].name + ' 2')
    await expect.poll(async () => (await mine())[i].name).toBe(five[i].name + ' 2')
  }
  expect((await mine()).map((l) => ({ ...l, name: l.name.replace(/ 2$/, '') }))).toEqual(five)
  // a new draft: in place of an old one nobody changed, next to one somebody did, and a deleted one comes back only then
  const names = () => page.evaluate(() => BDGame.loadLevels().map((l) => l.name))
  await page.evaluate(() => { const all = BDGame.loadLevels(); all.splice(1, 1); BDGame.saveLevels(all) })
  await page.goto(home + '?edit')
  expect(await names()).toEqual(['Flat world 2', 'Mine entrance 2', 'Deep mine 2', 'The chest 2', ...alts])
  await page.evaluate(() => {
    const was = { ...BDLearnAlts[0], name: 'Flat world' }, all = [{ ...was, statId: undefined, sid: '0123456789abcdef' }, { ...BDLearn[2], rows: BDLearn[2].rows.map((r) => r.replace('L', 'p')) }]
    BDGame.saveLevels(all); localStorage.removeItem('blockdash_learn_given')
  })
  await page.goto(home + '?edit')
  expect(await names()).toEqual(['Flat world', 'Mine entrance', 'Storm coming', 'Mine entrance (new)', 'Deep mine', 'The chest', ...alts])
  const after = await mine()
  expect([after[0].sid, after[0].gear, after[0].statId]).toEqual(['0123456789abcdef', true, 'learn-flat-world'])
  await expect(page.getByText(/tutorial level 3, changed since/)).toBeVisible()
  // the next draft takes the place of an old "(new)" too, so they don't pile up
  const before = await names()
  await page.evaluate(() => {
    BDGame.saveLevels(BDGame.loadLevels().map((l) => (l.name === 'Mine entrance (new)' ? { ...BDLearnAlts[2], statId: undefined, name: l.name, sid: l.sid } : l)))
    localStorage.removeItem('blockdash_learn_given')
  })
  await page.goto(home + '?edit')
  expect(await names()).toEqual(before)
  expect((await mine()).find((l) => l.name === 'Mine entrance (new)').fade).toBe(0.65)
  // and each one plays
  await page.evaluate(() => {
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === window.opened) window.testGame = { s, p }; return original(s, p, b) }
  })
  const at = [[40], [40], [22, 76, 86, 98, 142, 190, 205], [64], [90, 97, 180]]
  for (let i = 0; i < 5; i++) {
    await page.evaluate((i) => { window.opened = BDLearn[i].name; BDGame.showPlay(BDLearn[i], BDGame.showMenu, false) }, i)
    for (const x of at[i]) {
      await page.evaluate((x) => { const s = testGame.s; s.state = 'run'; s.player.x = x; s.player.y = s.spawn.y + 0.1; s.player.vy = 0 }, x)
      await page.waitForTimeout(i === 2 && x > 70 && x < 120 ? 350 : 500)
      await page.locator('#play-canvas').screenshot({ path: info.outputPath('play' + (i + 1) + '-' + x + '.png') })
    }
  }
  // the ride, all the way, pressing nothing
  await page.evaluate(() => { window.opened = BDLearn[2].name; BDGame.showPlay(BDLearn[2], BDGame.showMenu, false) })
  await page.evaluate(() => { const s = testGame.s; s.player.x = 50; s.player.y = s.spawn.y + 0.1 })
  for (let n = 0; n < 6; n++) { await page.waitForTimeout(1350); await page.locator('#play-canvas').screenshot({ path: info.outputPath('play9-' + n + '.png') }) }
  await expect.poll(() => page.evaluate(() => testGame.s.player.x), { timeout: 8000 }).toBeGreaterThan(125)
  expect(await page.evaluate(() => [testGame.s.attempts, testGame.s.armor])).toEqual([1, 1])
})

test('A title with something new waits for a press, not in the first second; told once, it closes by itself', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_TITLE = false
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === window.opened) window.testGame = { s, p }; return original(s, p, b) }
    window.said = new Set()
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { said.add(t); return draw.call(this, t, ...a) }
  })
  const open = (lvl) => page.evaluate((lvl) => { said.clear(); const l = typeof lvl === 'number' ? BDLearn[lvl] : lvl; window.opened = l.name; BDGame.showPlay(l, BDGame.showMenu, false) }, lvl)
  const going = () => page.evaluate(() => testGame.s.runT > 0)
  const said = (t) => page.evaluate((t) => window.said.has(t), t)
  const rows = flat()
  await open({ name: 'First', rows })
  await page.waitForTimeout(300)
  await page.keyboard.press('Space') // too soon
  await page.waitForTimeout(3000)
  expect(await going()).toBe(false)
  expect(await said('▶ press space to start')).toBe(true)
  await page.keyboard.press('Space')
  await expect.poll(going).toBe(true)
  await open({ name: 'Nothing new', rows })
  await expect.poll(going, { timeout: 5000 }).toBe(true) // by itself
  expect(await said('▶ press space to start')).toBe(false)
  // a Blink: jump is known, but it's still said
  await open({ name: 'Blink', rows: rows.map((r, y) => (y === 10 ? r.slice(0, 20) + 'I' + r.slice(21) : r)) })
  await page.waitForTimeout(1300)
  expect(await said('TO JUMP OR TELEPORT')).toBe(true)
  await page.locator('#play-canvas').click()
  await expect.poll(going).toBe(true)
  // the tutorial levels' own words: new once, and nothing ever says just TELEPORT
  for (let i = 1; i < 5; i++) {
    await open(i)
    await page.waitForTimeout(1300)
    await page.locator('#play-canvas').screenshot({ path: info.outputPath('title' + (i + 1) + '.png') })
    expect(await said('▶ press space to start')).toBe(true)
    expect(await said('TO TELEPORT')).toBe(false)
    await page.keyboard.press('Space')
    await expect.poll(going).toBe(true)
  }
  // the tutorial levels wait every time, even when you've seen it
  await open(1)
  await page.waitForTimeout(3500)
  expect(await going()).toBe(false)
  await page.keyboard.press('Space')
  await expect.poll(going).toBe(true)
})

test('Learn to play: the cat moves on with you, and you stop at the chest and open it', async ({ page }, info) => {
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_TITLE = true
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'The chest' && !window.testGame) window.testGame = { s, p }; return original(s, p, b) }
    window.said = new Set()
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { said.add(t); return draw.call(this, t, ...a) }
    BDGame.showPlay(BDLearn[4], BDGame.showMenu, false)
  })
  const said = (t) => page.evaluate((t) => window.said.has(t), t)
  // three bumps at the little holes, and it says to keep holding
  for (let n = 0; n < 3; n++) { await page.evaluate((n) => { testGame.s.soft = { t: testGame.s.time - 0.5 + n * 0.01, v: 0 } }, n); await page.waitForTimeout(80) }
  await expect.poll(() => said('KEEP HOLDING SPACE!')).toBe(true)
  const go = (x) => page.evaluate((x) => { const s = testGame.s; s.state = 'run'; s.flying = false; s.soft = null; s.player.x = x; s.player.y = s.spawn.y + 0.1; s.player.vy = 0 }, x)
  for (const x of [26, 49, 67, 89, 122, 131, 158, 160]) { await go(x); await page.waitForTimeout(300) }
  await page.evaluate(() => said.clear())
  await page.waitForTimeout(300)
  expect(await said('KEEP HOLDING SPACE!')).toBe(false) // at the Blink it's done with that
  // the chest: you can't run past, or jump over it
  const chest = await page.evaluate(() => BDLearn[4].rows[8].indexOf('\u01e4'))
  await go(chest - 3)
  await page.keyboard.press('Space')
  await page.waitForTimeout(1600)
  const at = () => page.evaluate(() => ({ x: testGame.s.player.x, score: testGame.s.score }))
  const before = await at()
  expect(before.x).toBeGreaterThan(chest - 2)
  expect(before.x).toBeLessThan(chest)
  expect(await said('TO OPEN')).toBe(true)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('chest1.png') })
  await page.keyboard.press('Space')
  await page.waitForTimeout(600)
  expect((await at()).score).toBe(before.score + 200)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('chest2.png') })
  await expect.poll(async () => (await at()).x, { timeout: 5000 }).toBeGreaterThan(chest + 2) // and on to the portal
})

test('Learn to play: the cat tells you about checkpoints, and when you jump over one', async ({ page }, info) => {
  await page.goto(home)
  await page.evaluate(() => {
    window.BD_NO_TITLE = true
    const original = window.BDPlayPhysics
    window.BDPlayPhysics = (s, p, b) => { if (p.level.name === 'Mine entrance' && !window.testGame) window.testGame = { s, p }; return original(s, p, b) }
    window.said = new Set()
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { said.add(t); return draw.call(this, t, ...a) }
    BDGame.showPlay(BDLearn[2], BDGame.showMenu, false)
  })
  const said = (t) => page.evaluate((t) => window.said.has(t), t)
  const oops = 'OOPS! YOU MISSED THE CHECKPOINT!'
  const [first, second] = await page.evaluate(() => [...BDLearn[2].rows[19]].flatMap((c, x) => (c === 'C' ? [x] : [])))
  const go = (x, up) => page.evaluate(([x, up]) => { const s = testGame.s; s.state = 'run'; s.flying = false; s.soft = null; s.player.x = x; s.player.y = s.spawn.y + 0.1 - up; s.player.vy = 0 }, [x, up])
  await page.waitForTimeout(300)
  await go(first - 18, 0)
  await page.waitForTimeout(1500)
  expect(await said('TOUCH THE CHECKPOINT TO SAVE!')).toBe(true)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('cat1.png') })
  await expect.poll(() => page.evaluate(() => !!testGame.s.checkpoint)).toBe(true) // touched: nothing to say
  await page.waitForTimeout(400)
  expect(await said(oops)).toBe(false)
  await go(second - 1, 3)
  await expect.poll(() => said(oops)).toBe(true)
  await page.waitForTimeout(300)
  await page.locator('#play-canvas').screenshot({ path: info.outputPath('cat2.png') })
  expect(await page.evaluate(() => testGame.s.checkpoint.x)).toBe(first)
  await page.waitForTimeout(2600)
  await page.evaluate(() => said.clear())
  await page.waitForTimeout(200)
  expect(await said(oops)).toBe(false) // it doesn't go on about it
})

test('My Levels: take a picture of any level, see it on the card, paint on it, take it off', async ({ page }, info) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto(home + '?edit')
  await page.evaluate(() => { // a flat one, and a tall wide one
    BDGame.saveLevels([{ ...BDLearn[0], statId: undefined, sid: 'aaaaaaaaaaaaaaaa' }, { ...BDLearn[2], statId: undefined, sid: 'bbbbbbbbbbbbbbbb' }])
    BDGame.showTab('mine')
  })
  const cards = page.locator('.level-card.my-level'), pics = cards.locator('.level-pic img')
  await expect(cards).toHaveCount(2)
  await expect(cards.locator('.level-pic')).toHaveCount(0) // none until you take one
  await page.getByRole('button', { name: 'Take a picture of Mine entrance' }).click()
  await page.screenshot({ path: info.outputPath('camera.png') })
  await page.locator('.photo-level').click({ position: { x: 300, y: 100 } })
  await page.getByRole('button', { name: '✔ Use this photo' }).click()
  await expect(pics).toHaveCount(1)
  await expect(cards.nth(1).locator('.level-pic img')).toHaveCount(1)
  await page.screenshot({ path: info.outputPath('card.png') })
  await page.reload()
  await expect(pics).toHaveCount(1) // it's kept
  // paint on the other one's
  await page.getByRole('button', { name: 'Take a picture of Flat world' }).click()
  await page.getByRole('button', { name: '✏ Paint on it' }).click()
  await expect(page.getByText('Your own picture for Flat world')).toBeVisible()
  await page.screenshot({ path: info.outputPath('paint.png') })
  await page.getByRole('button', { name: '← My Levels' }).click()
  await expect(pics).toHaveCount(2)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.screenshot({ path: info.outputPath('phone.png') })
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.getByRole('button', { name: 'Take a picture of Flat world' }).click()
  await page.getByRole('button', { name: '🗑 No picture' }).click()
  await expect(pics).toHaveCount(1)
  // deleting the level takes its picture with it
  await cards.nth(1).getByRole('button', { name: '🗑 Delete' }).click()
  await expect(cards).toHaveCount(1)
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.blockdash_levelframes_v1)))).toEqual([])
  // the official levels still have theirs
  await page.evaluate(() => BDGame.showTab('pictures'))
  await expect(page.getByText('Your own picture for each official level')).toBeVisible()
})

test('Level Maker: 📷 Photo saves the whole level, with the robot\'s way through once it has played', async ({ page }, info) => {
  // the robot's real answer, worked out here: its server may not be running
  await page.route('http://localhost:8766/solve', async (route) => {
    const r = require('child_process').spawnSync(process.execPath, ['robot/solve-one.js'], { input: route.request().postData(), encoding: 'utf8', maxBuffer: 1e8 })
    await route.fulfill({ body: r.stdout, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto(home + '?edit')
  await page.evaluate(() => { BDGame.saveLevels([{ ...BDLearn[2], statId: undefined, sid: 'aaaaaaaaaaaaaaaa' }]); BDGame.showTab('mine') })
  await page.locator('.level-card.my-level').getByRole('button', { name: '✏ Edit' }).click()
  const shoot = async (as) => {
    const wait = page.waitForEvent('download')
    await page.getByRole('button', { name: '📷 Photo' }).click()
    const file = await wait
    expect(file.suggestedFilename()).toBe('mine-entrance-photo.png')
    const at = info.outputPath(as)
    await file.saveAs(at)
    const b = require('fs').readFileSync(at)
    const [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)]
    expect(Math.max(w, h)).toBeLessThan(8000)
    expect(Math.min(w, h)).toBeGreaterThan(600)
    return b
  }
  const plain = await shoot('plain.png')
  await expect(page.getByText('press 🤖 Robot first')).toBeVisible()
  await page.screenshot({ path: info.outputPath('maker.png') })
  await page.getByRole('button', { name: '🤖 Robot' }).click()
  await expect(page.getByText('The robot beat it')).toBeVisible({ timeout: 60000 })
  const robot = await shoot('robot.png')
  expect(robot.equals(plain)).toBe(false)
})
