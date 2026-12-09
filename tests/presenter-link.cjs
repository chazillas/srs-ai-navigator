const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-webgl']
  });
  try {
    const context = await browser.newContext({permissions:['clipboard-read','clipboard-write']});
    const page = await context.newPage();
    const check = async (tab, beat) => {
      await tab.locator('.twin-step-count strong').filter({hasText: new RegExp('^' + String(beat).padStart(2,'0') + '$')}).waitFor();
      assert.doesNotMatch(await tab.getByTestId('story-play').innerText(), /Pause/);
    };
    await page.goto(base + '#case');
    for(let beat = 1; beat <= 19; beat++) {
      await check(page, beat);
      if(beat < 19) {
        await page.waitForTimeout(460);
        await page.getByTestId('story-next').click();
      }
    }
    const readEvidence = tab => tab.locator('.twin-step-count').getAttribute('aria-label');
    const reference = await readEvidence(page);
    await page.getByText('Presentation tools', {exact:true}).click();
    await page.getByTestId('story-copy-link').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(copied, base + '#case?beat=19');
    const fresh = await context.newPage();
    await fresh.goto(copied);
    await check(fresh, 19);
    assert.equal(await readEvidence(fresh), reference);
    await fresh.reload();
    await check(fresh, 19);
    for(const invalid of ['0','20','oops','1.5']) {
      await fresh.goto(base + '#case?beat=' + invalid);
      await check(fresh, 1);
    }
    await fresh.goto(base + '#case?beat=7');
    await check(fresh, 7);
    await fresh.goBack();
    await check(fresh, 1);
    console.log('PASS: 19 guided steps, copy, fresh tab, refresh, invalid input, same-page navigation, Back.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
