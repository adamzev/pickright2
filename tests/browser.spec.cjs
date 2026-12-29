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
