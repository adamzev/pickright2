const { test, expect } = require('@playwright/test')
const fs = require('fs'), path = require('path')
const docs = path.join(__dirname, '..', '..', 'docs')
const open = async (page, weird, lang) => {
  const outside = []
  await page.route('**/*', (route) => { const u = new URL(route.request().url()); if (/translate/.test(u.href)) outside.push(u.href); const f = path.resolve(docs, '.' + u.pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? route.fulfill({ path: f }) : route.abort() })
  await page.addInitScript(([w, l]) => { window.BD_NO_TITLE = true; localStorage.setItem('blockdash_weird_tasks', '{"easy":1,"shop":1}'); localStorage.setItem('blockdash_lang', l); if (w) { localStorage.setItem('blockdash_weird', '1'); sessionStorage.setItem('blockdash_weird_theo', '1') } }, [weird, lang])
  await page.goto('http://localhost/blockdash.html')
  await page.waitForFunction(() => window.BDGame)
  await page.evaluate(() => { window.BDWeirdAds.menu(false); window.BDWeirdAds.menu = () => {}; BDGame.showMenu() })
  return outside
}
const press = async (page, words) => page.locator('button:not(.weird-fell)', { hasText: words }).first().evaluate((b) => b.click())
test('words: weird everywhere, put through only once, and back to normal after', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)))
  const outside = await open(page, true, 'en')
  await expect(page.locator('h1').first()).toHaveText('Brick Hurry: The News Is Strange!!!')
  await expect(page.getByRole('button', { name: /Turn off The Weird Update/ })).toBeVisible()
  await expect(page.locator('input').first()).toHaveAttribute('placeholder', /Where did the floors go/)
  await page.screenshot({ path: process.env.SHOT + '/d-menu.png' })
  await press(page, 'Money hole'); await page.waitForTimeout(300)
  const once = await page.evaluate(() => document.body.innerText); await page.waitForTimeout(500)
  expect(await page.evaluate(() => document.body.innerText)).toBe(once)
  await page.screenshot({ path: process.env.SHOT + '/d-shop.png' })
  await press(page, /^\W*Myself$/); await page.waitForTimeout(200)
  // the search still finds a level by its real name, and typing is left alone
  await press(page, /^\W*Be a toy$/); await page.locator('input').first().fill('fortress'); await expect(page.getByText('Strong grandma house').first()).toBeVisible()
  await expect(page.locator('input').first()).toHaveValue('fortress'); await page.locator('input').first().fill('')
  // somebody's own level name, a warning and a private-details note are left alone
  const kept = await page.evaluate(async () => {
    const add = (html) => { const d = document.createElement('div'); d.innerHTML = html; document.body.append(d); return d }
    const a = add('<div class="level-card"><span class="name">the best cat level</span></div>'), b = add('<p>Flashing and moving lights may cause seizures.</p>'), c = add("<p>Please don't write your name, age or where you live.</p>")
    await new Promise((r) => setTimeout(r, 50)); const t = [a, b, c].map((x) => x.textContent); [a, b, c].forEach((x) => x.remove()); return t
  })
  expect(kept).toEqual(['the best cat level', 'Flashing and moving lights may cause seizures.', "Please don't write your name, age or where you live."])
  await page.evaluate(() => { const rows = Array.from({ length: 12 }, (_, y) => (y === 11 ? 's' : '.').repeat(200)); rows[10] = '..P..Z' + '.'.repeat(194); BDGame.showPlay({ name: 'my cat level', rows }, BDGame.showMenu, false) })
  await page.waitForTimeout(700)
  await expect(page.locator('.pause-btn')).toContainText('Freeze'); await expect(page.locator('.att').last()).toHaveText(/Oops number \d/)
  await page.screenshot({ path: process.env.SHOT + '/d-play.png' })
  await page.evaluate(() => BDWeirdAds.show()); await page.waitForTimeout(400)
  await page.screenshot({ path: process.env.SHOT + '/d-ad.png' })
  await page.evaluate(() => { BDWeirdAds.close(); BDGame.showMenu() })
  await press(page, /Turn off The Weird/); await expect(page.locator('h1').first()).toHaveText('Block Dash')
  expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/floors|Suspicious/i)
  expect(outside).toEqual([]); expect(errors).toEqual([])
})
test('words: normal without The Weird Update, and other languages are left alone', async ({ browser }) => {
  for (const [weird, lang, sees] of [[false, 'en', 'Mystery Box'], [true, 'es', 'Caja misteriosa']]) {
    const page = await browser.newPage(); await open(page, weird, lang)
    await page.evaluate(() => document.querySelector('.menu-tabs').lastElementChild.click()) // (the box is under More)
    await expect(page.getByText(sees).first()).toBeVisible(); expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/Suspicious cardboard|floor/i)
    await page.close()
  }
})
