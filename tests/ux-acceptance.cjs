const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const { simulateHospital } = require('../src/lib/hospital-sim.ts');

const baseline = simulateHospital([]);
const committed = simulateHospital(['front-door']);
const base = process.env.APP_URL;
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

async function record(page, label) {
  const text = await page.locator('body').innerText();
  await fs.writeFile('ux-evidence/' + label + '.txt', text);
  await page.screenshot({ path: 'ux-evidence/' + label + '.png' });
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
  return state;
}

async function advance(page, index) {
  // The simulator debounces transitions to avoid accidental double advances.
  await page.waitForTimeout(500);
  await page.getByTestId('story-next').click();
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
  const signature = await opening.getAttribute('data-story-simulation');
  assert.ok(signature);
  await assertOpeningAction(page, viewports[device]);
  await record(page, device + '-opening');
  await checkEvidence(page, 'opening');

  const preview = await advance(page, 0);
  assert.equal(await preview.getAttribute('data-story-simulation'), signature);
  await checkEvidence(page, 'preview');
  await record(page, device + '-preview');

  const result = await advance(page, 1);
  assert.notEqual(await result.getAttribute('data-story-simulation'), signature);
  await checkEvidence(page, 'result');
  await record(page, device + '-result');

  const seen = new Set();
  for (let i = 2; i <= 18; i++) {
    const state = await step(page, i);
    const id = await state.getAttribute('data-story-state-id');
    assert.ok(id && !seen.has(id), 'Expected a distinct state at beat ' + (i + 1));
    seen.add(id);
    if (i < 18) await advance(page, i);
  }
  const final = await step(page, 18);
  const stateId = await final.getAttribute('data-story-state-id');
  const copy = page.getByTestId('story-copy-link');
  if (!(await copy.isVisible())) await page.locator('summary').filter({hasText:/presentation tools/i}).click();
  await copy.click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, base + '#case?beat=19');
  const fresh = await context.newPage();
  await fresh.goto(copied);
  assert.equal(await (await step(fresh, 18)).getAttribute('data-story-state-id'), stateId);
  await fresh.reload();
  assert.equal(await (await step(fresh, 18)).getAttribute('data-story-state-id'), stateId);
  console.log(device + ': first intervention verified, 19 beats navigated, copied link reopened and refreshed');
}

function orderedPair(text, first, second) {
  const numbers = text.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  return numbers.some((number, index) => number === first && numbers.slice(index + 1).includes(second));
}

async function patientJourneyProof(page, phase) {
  const article = page.getByRole('article', { name: 'Patient journey' });
  const measurement = article.getByRole('region', { name: 'Simulation measurement' });
  const copy = (await measurement.innerText()).replace(/\s+/g, ' ');
  const before = Number(baseline.stageResults.access.averageWaitHours.toFixed(1));
  const after = Number(committed.stageResults.access.averageWaitHours.toFixed(1));
  assert.match(copy, /average.*wait.*hours/i);
  if (phase === 'result') {
    assert.ok(orderedPair(copy, before, after), copy);
    assert.ok(orderedPair(copy, baseline.completed, committed.completed), copy);
    assert.match(copy, /completed journeys/i);
    assert.match(copy, new RegExp('still limiting flow.*' + committed.stageResults[committed.constraint].name, 'i'));
    assert.match(copy, new RegExp('\\b' + committed.stageResults[committed.constraint].peakQueue + '\\b'));
  } else {
    assert.ok(copy.includes(String(before)), copy);
    assert.doesNotMatch(copy, /\bafter\b/i);
    assert.match(await article.innerText(), phase === 'opening' ? /repeat|again/i : /same record|one intake/i);
  }
}

async function checkEvidence(page, phase) {
  if (await page.getByRole('article', { name: 'Patient journey' }).count()) {
    await patientJourneyProof(page, phase);
    return;
  }
  const article = page.locator('article').filter({has: page.getByTestId('story-next')});
  if (phase === 'result') {
    const local = await article.locator('figure').filter({hasText: /patient intake/i}).innerText();
    assert.match(local, /patients waiting at peak/i);
    assert.ok(orderedPair(local, baseline.stageResults.access.peakQueue, committed.stageResults.access.peakQueue), local);
    const system = await article.locator('figure').filter({hasText: /whole hospital/i}).innerText();
    assert.ok(orderedPair(system, baseline.completed, committed.completed), system);
    assert.match(system, /journeys completed/i);
    assert.match(system, new RegExp(committed.stageResults[committed.constraint].name + '\\s+remaining bottleneck', 'i'));
  } else {
    assert.equal(await article.locator('figure').count(), 0);
    assert.match(await article.innerText(), phase === 'opening' ? /repeat|again/i : /one check-in|once/i);
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
