// Uses the built site the way a phone does: sign in, log a mood, see it on the other phone, take it back, open every page.
// The sheet's real script answers, on a sheet that only exists in memory.
import assert from 'node:assert/strict'
import { people, sheetUrl } from '../src/config.js'
import { openSite, run, until } from './browser.mjs'
import { fakeSheet } from './fake-sheet.mjs'

const password = 'only for the tests'
const sheet = fakeSheet()
sheet.props.set('password', password)
sheet.setup()

const site = await openSite({ [sheetUrl]: (text) => JSON.stringify(sheet.raw(JSON.parse(text))) })
const one = await site.phone()
const two = await site.phone()
const [me, you] = people.map((p) => p.name)

const signIn = async (page, name, typed) => {
  await page.goto(site.site)
  await page.getByRole('button', { name }).tap()
  await page.getByLabel('Password').fill(typed)
  await page.getByRole('button', { name: 'Open Kifna' }).tap()
}

await run(site, {
  'a wrong password is refused': async () => {
    await signIn(one, me, 'nope')
    await one.getByText("That password isn't right").waitFor()
  },
  'both sign in': async () => {
    await signIn(one, me, password)
    await one.getByText('How are you?').waitFor()
    await signIn(two, you, password)
    await two.getByText('How are you?').waitFor()
  },
  'log a mood with a note': async () => {
    await one.getByRole('group', { name: 'Log your mood' }).getByRole('button', { name: 'Hungry' }).tap()
    await one.getByLabel('Add a note').last().fill('anything with cheese')
    await one.getByRole('button', { name: 'Done' }).tap()
    await until('the mood and its note are in the sheet', () => sheet.rows().length === 1 && sheet.rows()[0].includes('anything with cheese'))
  },
  'the other phone sees it': async () => {
    await two.reload()
    await two.getByRole('heading', { name: 'Hungry' }).waitFor()
    await two.getByText('anything with cheese').waitFor()
  },
  'take a mood back': async () => {
    await one.getByRole('group', { name: 'Log your mood' }).getByRole('button', { name: 'Great' }).tap()
    await until('the second mood is in the sheet', () => sheet.rows().length === 2)
    await one.getByRole('button', { name: 'Undo this mood' }).tap()
    await until('it is gone from the sheet', () => sheet.rows().length === 1)
    await one.getByText('You: hungry').waitFor()
  },
  'every page opens': async () => {
    await one.getByRole('button', { name: 'Month', exact: true }).tap()
    await one.locator('.list').getByText(me).waitFor()
    await one.getByRole('button', { name: 'Settings' }).tap()
    await one.getByText('Everything is saved in the sheet').waitFor()
    await one.getByRole('button', { name: 'Now' }).tap()
    await one.getByText('You: hungry').waitFor()
  },
  'stays signed in after closing, even when other sites filled the storage': async () => {
    const full = await site.phone()
    await full.goto(site.site)
    await full.evaluate(() => {
      for (let n = 4e6, i = 0; n >= 1; i++) try { localStorage.setItem('other' + i, 'x'.repeat(n)) } catch { n = Math.floor(n / 2) }
    })
    await signIn(full, me, password)
    await full.getByText('You: hungry').waitFor()
    await until('the sign-in is saved', () => full.evaluate(() => new Promise((ok) => {
      const open = indexedDB.open('kifna', 1)
      open.onsuccess = () => {
        const all = open.result.transaction('kept').objectStore('kept').getAllKeys()
        all.onsuccess = () => { open.result.close(); ok(all.result.length === 2) }
      }
    })))
    const again = await full.context().newPage()
    await full.close()
    await again.goto(site.site)
    await again.getByText('You: hungry').waitFor({ timeout: 8000 })
    await again.getByRole('button', { name: 'Settings' }).tap()
    again.once('dialog', (d) => d.accept())
    await again.getByRole('button', { name: /sign out/i }).tap()
    await again.reload()
    await again.getByText('Who are you?').waitFor({ timeout: 8000 })
  },
  'the demo opens': async () => {
    const guest = await site.phone()
    await guest.goto(site.site + '?demo')
    await guest.getByRole('group', { name: 'Log your mood' }).waitFor()
    assert.equal(sheet.rows().length, 1)
  },
})
