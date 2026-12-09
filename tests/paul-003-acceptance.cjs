const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const { simulateHospital } = require('../src/lib/hospital-sim.ts');

const baseline = simulateHospital([]);
const committed = simulateHospital(['front-door']);
const { HOSPITAL_STORY_STATES } = require('../src/lib/hospital-story.ts');
const base = process.env.APP_URL;
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

async function record(page, label) {
  const text = await page.locator('body').innerText();
  await fs.writeFile('ux-evidence/' + label + '.txt', text);
  await page.screenshot({ path: 'ux-evidence/' + label + '.png' });
  await page.screenshot({ path: 'ux-evidence/' + label + '-full.png', fullPage: true });
  return text;
}

async function verify() {
  await fs.mkdir('ux-evidence', { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-webgl'] });
  try {
    for (const [device, viewport] of Object.entries(viewports)) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      try {
        await page.goto(base + '#case');
        await testStory(page, context, device);
      } catch (error) {
        await record(page, device + '-failure');
        throw error;
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

async function step(page, index) {
  const state = page.locator('[data-story-index="' + index + '"]');
  await state.waitFor();
  assert.equal(await state.getAttribute('data-story-state-id'), HOSPITAL_STORY_STATES[index].stateId);
  return state;
}

async function advance(page, index) {
  // The simulator debounces transitions to avoid accidental double advances.
  await page.waitForTimeout(500);
  const next = page.getByTestId('story-next');
  await next.focus();
  await page.keyboard.press('Enter');
  return step(page, index + 1);
}

async function assertOpeningAction(page, viewport) {
  const cta = page.getByTestId('story-next');
  assert.ok(await cta.isVisible(), 'Opening action should be visible');
  assert.ok(await cta.isEnabled(), 'Opening action should be enabled');
  const bounds = await cta.boundingBox();
  assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= viewport.width + 1, 'Action must fit horizontally');
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height + 1, 'Opening action must fit above the fold');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= viewport.width + 1, 'Opening page must fit the viewport');
}

async function testStory(page, context, device) {
  const opening = await step(page, 0);
  const openingId = await opening.getAttribute('data-story-state-id');
  const signature = await opening.getAttribute('data-story-simulation');
  assert.ok(signature);
  await assertOpeningAction(page, viewports[device]);
  await record(page, device + '-opening');
  await checkEvidence(page, 'opening');

  const preview = await advance(page, 0);
  const previewId = await preview.getAttribute('data-story-state-id');
  assert.equal(await preview.getAttribute('data-story-simulation'), signature);
  await checkEvidence(page, 'preview');
  await record(page, device + '-preview');

  const result = await advance(page, 1);
  assert.notEqual(await result.getAttribute('data-story-simulation'), signature);
  await checkEvidence(page, 'result');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await record(page, device + '-result');

  const seen = new Set([openingId, previewId]);
  for (let i = 2; i <= 18; i++) {
    const state = await step(page, i);
    const id = await state.getAttribute('data-story-state-id');
    assert.ok(id && !seen.has(id), 'Expected a distinct state at beat ' + (i + 1));
    seen.add(id);
    if (i < 18) await advance(page, i);
  }
  assert.equal(seen.size, 19);
  const final = await step(page, 18);
  const stateId = await final.getAttribute('data-story-state-id');
  const copy = page.getByTestId('story-copy-link');
  if (!(await copy.isVisible())) {
    const disclosure = copy.locator('xpath=ancestor::details[1]/summary');
    if (await disclosure.count()) await disclosure.click();
    else await page.getByRole('button', { name: /presenter|presentation tools|controls|options/i }).first().click();
  }
  await copy.click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, base + '#case?beat=19');
  const fresh = await context.newPage();
  await fresh.goto(copied);
  assert.equal(await (await step(fresh, 18)).getAttribute('data-story-state-id'), stateId);
  await fresh.reload();
  assert.equal(await (await step(fresh, 18)).getAttribute('data-story-state-id'), stateId);
  for (let i = 0; i < 19; i++) {
    await fresh.goto(base + '#case?beat=' + (i + 1));
    await step(fresh, i);
  }
  for (const invalid of ['0','20','oops','1.5']) {
    await fresh.goto(base + '#case?beat=' + invalid);
    await step(fresh, 0);
  }
  await fresh.goto(base + '#case?beat=7');
  await step(fresh, 6);
  await fresh.goBack();
  await step(fresh, 0);
  console.log(device + ': first intervention verified, 19 beats navigated, copied link reopened and refreshed');
}

function orderedPair(text, first, second) {
  const numbers = text.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  return numbers.some((number, index) => number === first && numbers.slice(index + 1).includes(second));
}


function expectNumber(text, value) {
  assert.match(text, new RegExp('(?<![\\d.])' + String(value).replace('.', '\\.') + '(?![\\d.])'));
}

async function checkEvidence(page, phase) {
  const content = page.getByRole('article', {name: /how many times/i});
  const text = (await content.innerText()).replace(/\s+/g, ' ').trim();
  const entries = content.getByRole('listitem');
  assert.equal(await entries.count(), 3);
  assert.match(await entries.nth(0).innerText(), /arrival details/i);
  for (const i of [1,2]) assert.match(await entries.nth(i).innerText(), phase === 'opening' ? /arrival details/i : /details received/i);
  const local = baseline.stageResults.access;
  const applied = committed.stageResults.access;
  const beforeWait = Number(local.averageWaitHours.toFixed(1));
  const afterWait = Number(applied.averageWaitHours.toFixed(1));
  if (phase === 'opening') {
    assert.match(text, /parking/i);
    assert.match(text, /registration/i);
    assert.match(text, /intake/i);
    return;
  }
  if (phase === 'preview') {
    assert.match(text, /intake|check.in|record|front door/i);
    assert.doesNotMatch(text, /\b301\b|\b10\.0\s*(?:hours|hrs)\b/i);
    return;
  }
  const localQueue = orderedPair(text, local.peakQueue, applied.peakQueue);
  const localWait = orderedPair(text, beforeWait, afterWait);
  assert.match(text, /2\.4\s*days/i);
  assert.match(text, /10(?:\.0)?\s*(?:hrs?|hours?)/i);
  assert.ok(localQueue, 'Missing modeled local gain: ' + text);
  if (localQueue) assert.match(text, /peak.{0,45}(patient|queue|wait)|(patient|queue|wait).{0,45}peak/i);
  if (localWait) assert.match(text, /average.{0,45}(wait|hour)|(wait|hour).{0,45}average/i);
  assert.ok(orderedPair(text, baseline.completed, committed.completed), 'Missing hospital completions: ' + text);
  assert.match(text, /3 more journeys/i);
  assert.match(text, /of 600/i);
  assert.match(text, /complet|finish/i);
  assert.match(text, new RegExp(committed.stageResults[committed.constraint].name, 'i'));
  assert.match(text, /bottleneck|limit|constraint|sets the pace/i);
  for (const value of [baseline.completed, committed.completed]) expectNumber(text, value);
  console.log('First applied result: ' + text);
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
