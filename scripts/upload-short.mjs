// Upload a rendered Short to YouTube Studio and schedule it as public.
//
// Usage:
//   node scripts/upload-short.mjs uploads/<name>.json            # upload + schedule
//   node scripts/upload-short.mjs uploads/<name>.json --check    # validate the job file only (no browser)
//
// Job file (JSON):
//   {
//     "file": "E:\\remotion-media\\output\\<name>.mp4",
//     "title": "...",                       // <= 100 chars
//     "description": "...",                 // <= 5000 chars, <= 15 hashtags
//     "tags": ["...", "..."],               // <= 500 chars as YouTube counts them
//     "category": "Entertainment",          // optional, default Entertainment
//     "date": "Dec 12, 2026",               // Studio's date format
//     "time": "2:00 PM"                     // Studio's time zone (the channel's)
//   }
//
// Uses the signed-in Chrome profile E:\ProgramData\yt-studio-profile (override with
// YT_PROFILE_DIR) and real Chrome (override with YT_CHROME_PATH). Every field is read back
// and checked before the final Schedule click; the run stops (leaving a private draft) on any
// mismatch or if Studio's copyright check finds a claim. Screenshots of each step go to
// E:\remotion-media\output\upload-shots (override with YT_SHOTS_DIR).

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const CHANNEL_ID = process.env.YT_CHANNEL_ID || 'UCSDWubHzd9JtcVMnBO0yTcQ';
const chromePath = process.env.YT_CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = process.env.YT_PROFILE_DIR || 'E:\\ProgramData\\yt-studio-profile';
const shotsDir = process.env.YT_SHOTS_DIR || 'E:\\remotion-media\\output\\upload-shots';

const args = process.argv.slice(2);
const jobPath = args.find((a) => !a.startsWith('--'));
const checkOnly = args.includes('--check');
if (!jobPath) {
  console.log('Usage: node scripts/upload-short.mjs <job.json> [--check]');
  process.exit(1);
}

const job = JSON.parse(fs.readFileSync(path.resolve(jobPath), 'utf8'));
const key = path.basename(jobPath, '.json');
job.category = job.category || 'Entertainment';
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- validate the job file ----------
const problems = [];
if (!job.file || !fs.existsSync(job.file)) problems.push(`video file not found: ${job.file}`);
if (!job.title || job.title.length > 100) problems.push(`title must be 1-100 chars (has ${job.title?.length ?? 0})`);
if (/[<>]/.test(job.title || '') || /[<>]/.test(job.description || '')) problems.push('title/description must not contain < or >');
if ((job.description || '').length > 5000) problems.push(`description over 5000 chars (${job.description.length})`);
const hashtags = (job.description || '').match(/#\w+/g) || [];
if (hashtags.length > 15) problems.push(`more than 15 hashtags (${hashtags.length}) - YouTube would ignore them all`);
if (!Array.isArray(job.tags)) problems.push('tags must be an array');
const tagChars = (job.tags || []).reduce((a, t) => a + t.length + (t.includes(' ') ? 2 : 0), 0) + Math.max(0, (job.tags || []).length - 1);
if (tagChars > 500) problems.push(`tags are ${tagChars} chars, limit 500`);
if ((job.tags || []).some((t) => t.includes(','))) problems.push('a tag contains a comma');
if (!/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(job.date || '')) problems.push(`date must look like "Dec 12, 2026" (got "${job.date}")`);
if (!/^\d{1,2}:\d{2} (AM|PM)$/.test(job.time || '')) problems.push(`time must look like "2:00 PM" (got "${job.time}")`);

log(`job ${key}: title ${job.title?.length} chars, description ${job.description?.length} chars, ${hashtags.length} hashtags, ${job.tags?.length} tags (${tagChars}/500 chars), ${job.category}, ${job.date} ${job.time}`);
if (problems.length) {
  problems.forEach((p) => log('PROBLEM:', p));
  process.exit(1);
}
if (checkOnly) {
  log('job file OK (check only, nothing uploaded)');
  process.exit(0);
}
if (!fs.existsSync(profileDir)) {
  log(`YouTube profile not found: ${profileDir} - sign in once with "npm --prefix E:\\cartoon-roast-studio run yt:login"`);
  process.exit(1);
}

// ---------- Playwright (this project, else the copy installed in cartoon-roast-studio) ----------
let chromium;
for (const base of [path.resolve('package.json'), 'E:/cartoon-roast-studio/package.json']) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch {}
}
if (!chromium) {
  log('Playwright not found here or in E:\\cartoon-roast-studio - run "npm install --no-save playwright" first');
  process.exit(1);
}

fs.mkdirSync(shotsDir, { recursive: true });
const ctx = await chromium.launchPersistentContext(profileDir, {
  executablePath: chromePath,
  headless: false,
  viewport: { width: 1400, height: 950 },
  args: ['--disable-blink-features=AutomationControlled', '--mute-audio'],
});
const page = ctx.pages()[0] || (await ctx.newPage());
page.setDefaultTimeout(30000);
let n = 0;
const shot = async (name) => {
  const p = path.join(shotsDir, `${key}_${String(++n).padStart(2, '0')}_${name}.png`);
  await page.screenshot({ path: p });
  log('screenshot', p);
};
const fail = async (msg) => { await shot('abort'); throw new Error(msg); };
const dialog = 'ytcp-uploads-dialog';

try {
  try { await page.goto(`https://studio.youtube.com/channel/${CHANNEL_ID}/videos/short`, { waitUntil: 'commit' }); } catch {}
  await page.waitForTimeout(8000);
  if (page.url().includes('accounts.google.com')) await fail('not signed in to YouTube Studio');
  await shot('studio_loaded');

  // Open the upload dialog (Create > Upload videos, else the direct upload URL)
  let opened = false;
  try {
    await page.getByRole('button', { name: /^Create$/i }).first().click({ timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.getByText(/^Upload videos$/i).first().click({ timeout: 10000 });
    opened = true;
  } catch (e) { log('Create menu not found, using the upload URL:', e.message.split('\n')[0]); }
  if (!opened) {
    try { await page.goto(`https://studio.youtube.com/channel/${CHANNEL_ID}/videos/upload?d=ud`, { waitUntil: 'commit' }); } catch {}
    await page.waitForTimeout(8000);
  }

  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.waitFor({ state: 'attached', timeout: 20000 });
  await fileInput.setInputFiles(job.file);
  log('uploading', job.file);

  const titleBox = page.locator('#title-textarea #textbox').first();
  await titleBox.waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForTimeout(3000);
  const draftLink = await page.locator(`${dialog} a[href*="youtube.com/shorts/"], ${dialog} a[href*="youtu.be/"]`).first().getAttribute('href').catch(() => null);
  log('draft created:', draftLink, '(if the run stops, finish this draft in Studio instead of uploading again)');

  // Title
  await titleBox.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(job.title);
  await page.waitForTimeout(800);

  // Description (line by line so paragraph breaks survive)
  const descBox = page.locator('#description-textarea #textbox').first();
  await descBox.click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  const lines = job.description.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) await page.keyboard.insertText(lines[i]);
    if (i < lines.length - 1) await page.keyboard.press('Shift+Enter');
  }
  await page.waitForTimeout(1000);
  await page.locator(`${dialog} #title`).first().click().catch(() => {}); // closes any hashtag suggestion popup
  await page.waitForTimeout(800);

  if (norm(await titleBox.innerText()) !== norm(job.title)) await fail('title did not save as written');
  if (norm(await descBox.innerText()) !== norm(job.description)) await fail('description did not save as written');
  log('title and description OK');

  // Audience: not made for kids
  const notKids = page.locator('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').first();
  await notKids.scrollIntoViewIfNeeded();
  await notKids.click();
  await page.waitForTimeout(500);
  if ((await notKids.getAttribute('aria-checked')) !== 'true') await fail('"not made for kids" did not get selected');
  await shot('details');

  // Show more: altered content, tags, category
  await page.locator(`${dialog} #toggle-button`).first().click();
  await page.waitForTimeout(1500);

  const altNo = page.locator('tp-yt-paper-radio-button[name="VIDEO_HAS_ALTERED_CONTENT_NO"]').first();
  if (await altNo.count()) { await altNo.scrollIntoViewIfNeeded(); await altNo.click(); log('altered content: No'); }
  else log('WARN: altered-content question not found');

  const tagInput = page.locator(`${dialog} input[aria-label="Tags"], ${dialog} #tags-container input`).first();
  await tagInput.scrollIntoViewIfNeeded();
  await tagInput.click();
  await page.keyboard.type(job.tags.join(',') + ',', { delay: 8 });
  await page.waitForTimeout(1500);
  const chips = (await page.locator(`${dialog} ytcp-chip-bar ytcp-chip`).allInnerTexts()).map(norm).filter(Boolean);
  const missing = job.tags.filter((t) => !chips.includes(t));
  if (chips.length !== job.tags.length || missing.length) await fail(`tags mismatch: ${chips.length}/${job.tags.length}, missing ${missing.join(' | ')}`);
  log(`tags OK (${chips.length})`);

  const cat = page.locator(`${dialog} ytcp-form-select#category`).first();
  await cat.scrollIntoViewIfNeeded();
  if (!norm(await cat.innerText()).includes(job.category)) {
    await cat.click();
    await page.waitForTimeout(800);
    await page.locator(`tp-yt-paper-item:has-text("${job.category}")`).first().click();
    await page.waitForTimeout(800);
    if (!norm(await cat.innerText()).includes(job.category)) await fail(`category not set to ${job.category}`);
  }
  log('category:', job.category);
  await shot('details_more');

  // Next > Video elements > Checks
  const next = page.locator(`${dialog} #next-button`).first();
  await next.click();
  await page.waitForTimeout(2000);
  await next.click();
  await page.waitForTimeout(2500);

  // Wait (up to 10 min) for the copyright check
  let checks = 'pending';
  for (let i = 0; i < 60; i++) {
    const t = norm(await page.locator(dialog).first().innerText());
    if (/Copyright-protected content found|copyright claim/i.test(t)) { checks = 'claim'; break; }
    if (/No issues found/i.test(t)) { checks = 'clean'; break; }
    await page.waitForTimeout(10000);
  }
  await shot('checks');
  log('copyright check:', checks);
  if (checks === 'claim') await fail('copyright claim found - left as a private draft for review');
  if (checks === 'pending') log('WARN: copyright check still running - scheduling anyway; look at Studio > Content > Claims before it goes public');

  await next.click();
  await page.waitForTimeout(2500);

  // Visibility > Schedule
  await page.locator(`${dialog} #second-container-expand-button`).first().click();
  await page.waitForTimeout(1500);
  await page.locator(`${dialog} #datepicker-trigger`).first().click();
  await page.waitForTimeout(1200);
  await page.locator('ytcp-date-picker tp-yt-paper-input input, ytcp-date-picker input').first().click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(job.date);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  const timeInput = page.locator(`${dialog} #time-of-day-container input, ${dialog} #time-of-day-trigger input`).first();
  await timeInput.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(job.time);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  await page.locator(`${dialog} #second-container`).first().click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.waitForTimeout(800);

  const gotDate = norm(await page.locator(`${dialog} #datepicker-trigger`).first().innerText());
  const gotTime = norm(await timeInput.inputValue());
  await shot('schedule');
  if (gotDate !== job.date) await fail(`date shows "${gotDate}", expected "${job.date}"`);
  if (gotTime.replace(/\s/g, '') !== job.time.replace(/\s/g, '')) await fail(`time shows "${gotTime}", expected "${job.time}"`);
  log('schedule set:', gotDate, gotTime);

  const done = page.locator(`${dialog} #done-button`).first();
  if (!/Schedule/i.test(await done.innerText())) await fail('final button is not "Schedule"');
  await done.click();

  await page.getByText(/^Video scheduled$/i).first().waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForTimeout(1500);
  await shot('scheduled');
  const body = norm(await page.locator('body').innerText());
  log('SCHEDULED: public on', (body.match(/set to public on (.*?(?:AM|PM))/i) || [])[1] || '(see screenshot)');
  log('LINK:', (draftLink || '').replace(/\?.*$/, ''));
} catch (e) {
  log('STOPPED:', e.message.split('\n')[0]);
  await page.screenshot({ path: path.join(shotsDir, `${key}_error.png`) }).catch(() => {});
  process.exitCode = 1;
} finally {
  await page.waitForTimeout(1500);
  await ctx.close();
}
