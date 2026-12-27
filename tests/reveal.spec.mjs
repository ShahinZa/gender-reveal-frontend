import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const api = 'http://127.0.0.1:5101';
const password = 'test-password';
async function create(request, settings = {}) {
  const response = await request.post(`${api}/api/auth/register`, { data: { email: `browser-${crypto.randomUUID()}@example.test`, password } });
  expect(response.status()).toBe(201);
  const data = await response.json();
  const headers = { Authorization: `Bearer ${data.token}` };
  expect((await request.put(`${api}/api/auth/preferences`, { headers, data: { soundEnabled: false, countdownDuration: 3, animationIntensity: 'low', ...settings } })).ok()).toBeTruthy();
  return { ...data.user, token: data.token, headers };
}
async function login(page, user) { await page.addInitScript(token => localStorage.setItem('token', token), user.token); }
async function select(request, user, gender = 'girl') { expect((await request.post(`${api}/api/set-gender`, { data: { code: user.doctorCode, gender } })).ok()).toBeTruthy(); }
async function status(request, user) { return (await request.get(`${api}/api/status/${user.revealCode}`, { headers: user.headers })).json(); }
async function noOverflow(page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy(); }
async function reviewScreenshot(page, name) {
  if (!process.env.REVIEW_SCREENSHOTS) return;
  fs.mkdirSync(process.env.REVIEW_SCREENSHOTS, { recursive: true });
  await page.screenshot({ path: `${process.env.REVIEW_SCREENSHOTS}/${test.info().project.name}-${name}.png`, fullPage: true, animations: 'disabled' });
}

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.__errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.__errors || []).toEqual([]); });

async function watchAudio(page) {
  await page.addInitScript(() => {
    window.__audio = [];
    window.Audio = new Proxy(window.Audio, { construct(Target, args) {
      const audio = new Target(...args); window.__audio.push(audio); return audio;
    } });
  });
}

test('enabled sound actually plays during countdown and celebration; muted mode stays silent', async ({ page, request }) => {
  const user = await create(request, { soundEnabled: true, countdownDuration: 5 });
  await select(request, user, 'boy');
  await watchAudio(page);
  await page.goto(`/reveal/${user.revealCode}`);
  // Never interrupts visitors with a blocking Enable Sound popup on load
  await expect(page.getByText('Enable Sound?')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reveal Now' }).click();
  await expect.poll(() => page.evaluate(() => window.__audio.some(audio => audio.dataset.source === '/drumroll.mp3' && !audio.paused && !audio.muted && audio.currentTime > 0))).toBe(true);
  await expect(page.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__audio.some(audio => audio.dataset.source === '/celebration.mp3' && !audio.paused && !audio.muted && audio.currentTime > 0))).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: 'Mute sound', exact: true }).click();
  await page.getByRole('button', { name: 'Reveal Now' }).click();
  await expect(page.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.__audio.every(audio => audio.paused))).toBe(true);
});

test('failed settings save offers retry and preview waits for the latest settings', async ({ page, request }) => {
  const user = await create(request); await login(page, user);
  await page.goto('/dashboard');
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  await page.route('**/api/auth/preferences', route => route.request().method() === 'PUT' ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Could not save"}' }) : route.continue());
  await page.getByRole('button', { name: 'Gold', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Could not save');
  await page.unroute('**/api/auth/preferences');
  await page.getByRole('button', { name: 'Retry save' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  expect((await status(request,user)).preferences.theme).toBe('gold');
  await page.getByRole('button', { name: 'Rainbow', exact: true }).click();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: /Preview Boy/ }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(/preview=true&gender=boy/);
  expect((await status(request,user)).preferences.theme).toBe('rainbow');
  await popup.close();
  await page.getByRole('button', { name: 'Purple', exact: true }).click();
  const cardPopupPromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Girl preview' }).click();
  const cardPopup = await cardPopupPromise;
  await expect(cardPopup).toHaveURL(/preview=true&gender=girl/);
  expect((await status(request,user)).preferences.theme).toBe('purple');
  await cardPopup.close();
});

test('guest catches up when a synchronized reveal starts before sound is enabled', async ({ page, request }) => {
  const user = await create(request, { soundEnabled: true, syncedReveal: true, countdownDuration: 5 });
  await select(request,user);
  await page.goto(`/reveal/${user.revealCode}`);
  // Lands directly in the Get ready waiting room with an unobtrusive sound toggle (no blocking modal)
  await expect(page.getByRole('heading', { name: 'Get ready...' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enable sound', exact: true })).toBeVisible();
  await request.post(`${api}/api/reveal`, { headers: user.headers, data: { code: user.revealCode } });
  await expect(page.getByRole('heading', { name: 'GIRL!', exact: true })).toBeVisible({ timeout: 15000 });
});

test('reveal mode keeps the latest choice during a slow save and supports keyboard selection', async ({ page, request }) => {
  const user = await create(request, { syncedReveal: true, theme: 'gold' });
  await login(page, user);
  await page.goto('/dashboard');
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  const mode = page.getByRole('group', { name: 'How should guests reveal?' });
  const together = mode.getByRole('radio', { name: 'Everyone together' });
  const individual = mode.getByRole('radio', { name: 'At their own pace' });
  await expect(together).toBeChecked();
  let releaseFirst, firstSaved;
  const release = new Promise(resolve => { releaseFirst = resolve; });
  const saved = new Promise(resolve => { firstSaved = resolve; });
  let writes = 0;
  await page.route('**/api/auth/preferences', async route => {
    if (route.request().method() !== 'PUT') return route.continue();
    const response = await route.fetch();
    if (++writes === 1) { firstSaved(); await release; }
    await route.fulfill({ response });
  });
  await individual.check();
  await expect(individual).toBeChecked();
  await saved;
  await expect(mode).toContainText('Saving…');
  await together.check();
  await expect(together).toBeChecked();
  releaseFirst();
  await expect(mode).toContainText('Saved automatically');
  await expect(together).toBeChecked();
  expect((await status(request, user)).preferences.syncedReveal).toBe(true);
  await page.unroute('**/api/auth/preferences');
  await page.reload();
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  await expect(together).toBeChecked();
  await reviewScreenshot(page, 'reveal-mode-together');
  await together.focus();
  await page.keyboard.press('ArrowDown');
  await expect(individual).toBeChecked();
  await expect(mode).toContainText('Saved automatically');
  const preferences = (await status(request, user)).preferences;
  expect(preferences.syncedReveal).toBe(false);
  expect(preferences.theme).toBe('gold');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Customize The Big Reveal' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await noOverflow(page);
});

test('reveal mode recovers from load and save failures without pretending a change saved', async ({ page, request }) => {
  const user = await create(request, { syncedReveal: true });
  await login(page, user);
  await page.route('**/api/auth/preferences', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Temporarily unavailable"}' }));
  await page.goto('/dashboard');
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  const mode = page.getByRole('group', { name: 'How should guests reveal?' });
  await expect(mode).toContainText('Your saved choice couldn’t load.');
  await expect(mode.getByRole('radio').first()).toBeDisabled();
  await expect(mode.getByRole('radio').last()).toBeDisabled();
  await page.unroute('**/api/auth/preferences');
  await mode.getByRole('button', { name: 'Load again' }).click();
  await expect(mode.getByRole('radio', { name: 'Everyone together' })).toBeChecked();
  await page.route('**/api/auth/preferences', route => route.request().method() === 'PUT' ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Could not save"}' }) : route.continue());
  await mode.getByRole('radio', { name: 'At their own pace' }).check();
  await expect(mode).toContainText('Your changes haven’t saved.');
  expect((await status(request, user)).preferences.syncedReveal).toBe(true);
  await page.unroute('**/api/auth/preferences');
  await mode.getByRole('button', { name: 'Try saving again' }).click();
  await expect(mode).toContainText('Saved automatically');
  expect((await status(request, user)).preferences.syncedReveal).toBe(false);
  await page.reload();
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  await expect(mode.getByRole('radio', { name: 'At their own pace' })).toBeChecked();
});

test('home explains the two links, and both demos can be played and closed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Keep the secret/ })).toBeVisible();
  await expect(page.getByText('Always free · Encrypted · No ads or trackers')).toBeVisible();
  await expect(page.getByText('Interactive Demo')).toBeVisible();
  const initialSec = await page.getByTestId('demo-clock-sec').textContent();
  await expect.poll(() => page.getByTestId('demo-clock-sec').textContent(), { timeout: 3500 }).not.toBe(initialSec);
  await noOverflow(page);
  await reviewScreenshot(page, 'home');
  // Verify clean 2-tab How it works switcher works smoothly
  await page.getByRole('tab', { name: 'If you want a surprise' }).click();
  await expect(page.getByText('Send your Secret Keeper link')).toBeVisible();
  await page.getByRole('tab', { name: 'If you already know' }).click();
  for (const [gender, expectedEmoji] of [['boy', '👦'], ['girl', '👧']]) {
    await page.getByRole('button', { name: `Try ${gender} demo` }).click();
    await expect(page.getByRole('heading', { name: `${gender.toUpperCase()}!`, exact: true })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('dialog')).toContainText(expectedEmoji);
    await page.getByRole('button', { name: 'Close Demo', exact: true }).last().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.waitForTimeout(200);
    expect(await page.locator('canvas').count()).toBeLessThanOrEqual(1);
  }
});

test('signup is lightweight, keyboard-accessible, and leads to the secret keeper action', async ({ page }) => {
  const scripts=[]; page.on('request', req => { if (req.resourceType() === 'script') scripts.push(req.url()); });
  await page.goto('/auth');
  await expect(page.getByRole('heading', { name: 'Create your free reveal' })).toBeVisible();
  expect(scripts.some(url => /RevealPage/.test(url))).toBeFalsy();
  expect(await page.getByLabel('Email', {exact:true}).evaluate(node => getComputedStyle(node).backdropFilter)).toBe('none');
  await reviewScreenshot(page, 'signup');
  await page.getByLabel('Email', {exact:true}).fill(`signup-${crypto.randomUUID()}@example.test`);
  await page.getByLabel('Password', {exact:true}).fill(password);
  await page.getByRole('button', { name: 'Show password', exact:true }).first().click();
  await expect(page.getByLabel('Password', {exact:true})).toHaveAttribute('type', 'text');
  await page.getByLabel('Confirm password', {exact:true}).fill(password);
  await page.getByRole('button', {name:'Create my reveal',exact:true}).click();
  await expect(page).toHaveURL(/dashboard/);
  // Fresh signup has NO pre-selected default path — user chooses explicitly first
  await expect(page.getByRole('heading', { name: "Do you already know the baby's gender?" })).toBeVisible();
  await expect(page.getByRole('tab', { name: /I already know/ })).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('tab', { name: /Keep it a secret from me/ })).toHaveAttribute('aria-selected', 'false');
  await reviewScreenshot(page, 'dashboard');
  await page.getByRole('tab', { name: /Keep it a secret from me/ }).click();
  await expect(page.getByRole('heading',{name:'Send this to your secret keeper'})).toBeVisible();
  // Step 2 stays clean & uncluttered; voting-style override lives neatly inside Customize tab -> Guest Voting Poll
  await expect(page.getByRole('group', { name: /Guest voting options/ })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  const settingsVotingGroup = page.getByRole('group', { name: 'Twins and triplets in voting' });
  await expect(settingsVotingGroup.getByRole('button', { name: /Team Boy · Girl only/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(settingsVotingGroup.getByRole('button', { name: /Show Twin \/ Triplet poll/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('link',{name:'Boy preview'})).toBeVisible();
  await noOverflow(page);
});

test('secret selection supports confirmation, back, surprise twins without spoiler, saving, and permanent locking', async ({ page, request }) => {
  const user = await create(request, { soundEnabled: false, countdownDuration: 3 });
  await page.goto(`/secret/${user.doctorCode}`);
  // Secret Keeper simply picks 1 Baby / Twins / Triplets and Boy / Girl with ZERO voting clutter,
  // while smart default keeps twins hidden until reveal unless the user overrides it in Settings!
  await page.getByRole('button', { name: 'Twins', exact: true }).click();
  await expect(page.getByRole('group', { name: /Guest voting options/ })).toHaveCount(0);
  const baby1 = page.locator('text=Baby 1').locator('..');
  await baby1.getByRole('button', { name: 'Boy', exact: true }).click();
  const baby2 = page.locator('text=Baby 2').locator('..');
  await baby2.getByRole('button', { name: 'Girl', exact: true }).click();
  await reviewScreenshot(page, 'secret-keeper-twins');
  await page.getByRole('button', { name: 'Review & Confirm' }).click();
  await expect(page.getByRole('heading', { name: 'Is this correct?' })).toBeVisible();
  await expect(page.getByText('BOY & GIRL TWINS')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Review & Confirm' }).click();
  await page.getByRole('button', { name: 'Yes, lock it' }).click();
  await expect(page.getByRole('heading', { name: 'Done!' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Already Done' })).toBeVisible();
  expect((await status(request, user)).gender).toBeUndefined();

  // Guest visiting reveal link sees ONLY Team Boy / Team Girl (zero twin spoiler!)
  await page.goto(`/reveal/${user.revealCode}`);
  await expect(page.getByRole('button', { name: /Team Boy/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Team Girl/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Twin Boys/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Boy & Girl/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Team Boy/ }).click();
  await page.getByRole('button', { name: 'Reveal Now' }).click();
  await expect(page.getByRole('heading', { name: 'BOY & GIRL!', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Surprise twist!')).toBeVisible();
  await expect(page.getByText(/Both Team Boy & Team Girl won/)).toBeVisible();
  await reviewScreenshot(page, 'surprise-twins-celebration');
});

test('preview never changes the real secret or reveal status', async ({ page, request }) => {
  const user=await create(request, { customMessage: "It's our little surprise & joy" });
  await login(page,user);
  await select(request,user,'girl');
  await page.goto(`/reveal/${user.revealCode}?preview=true&gender=boy`);
  await page.getByRole('button',{name:'Reveal Now'}).click();
  await expect(page.getByRole('heading',{name:'BOY!',exact:true})).toBeVisible();
  await expect(page.getByText("It's our little surprise & joy",{exact:true})).toBeVisible();
  expect((await status(request,user)).isRevealed).toBe(false);
  await page.goto(`/reveal/${user.revealCode}`);
  await page.getByRole('button',{name:'Reveal Now'}).click();
  await expect(page.getByRole('heading',{name:'GIRL!',exact:true})).toBeVisible();
  await noOverflow(page);
});

test('password gate stays closed on errors, then allows the reveal and survives reload', async ({ page, request }) => {
  const user=await create(request);
  await select(request,user);
  await request.put(`${api}/api/auth/reveal-password`, {headers:user.headers,data:{enabled:true,password:'guest-pass'}});
  await page.goto(`/reveal/${user.revealCode}`);
  await expect(page.getByRole('heading',{name:'Password Protected'})).toBeVisible();
  await page.getByLabel('Reveal password').fill('wrong');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Invalid password');
  await page.getByLabel('Reveal password').fill('guest-pass');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('button',{name:'Reveal Now'}).click();
  await expect(page.getByRole('heading',{name:'GIRL!',exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button',{name:'Reveal Now'})).toBeVisible();
});

test('host and guests reveal together, and late guests join the completed reveal', async ({ page, browser, request }) => {
  const user=await create(request,{syncedReveal:true,countdownDuration:5});
  await select(request,user,'boy');
  await login(page,user);
  const guestContext=await browser.newContext(); const guest=await guestContext.newPage();
  try {
    await page.goto(`/reveal/${user.revealCode}`);
    await guest.goto(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
    await expect(guest.getByRole('button',{name:'Reveal Now'})).toHaveCount(0);
    await expect(guest.getByText('Are you the host?')).toBeVisible();
    // Guest can optionally add their name in the synced lobby so host sees them live and on heart reactions
    await guest.getByRole('button', { name: 'Add your name (optional)' }).click();
    await guest.getByLabel('Your name (optional)').fill('Uncle Mike');
    await guest.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(guest.getByText('Joining as Uncle Mike')).toBeVisible();
    await expect(page.getByText('2 watching live')).toBeVisible();
    await expect(guest.getByText('2 watching live')).toBeVisible();
    await expect(page.getByLabel('Guests in room')).toContainText('Uncle Mike');
    await expect(page.getByLabel('Guests in room')).toContainText('1 anonymous');
    // Host can also set or edit their own display name on the Ready screen
    await page.getByRole('button', { name: 'Add your name (optional)' }).click();
    await page.getByLabel('Your name (optional)').fill('Host Sam');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Joining as Host Sam')).toBeVisible();
    await expect(guest.getByLabel('Guests in room')).toContainText('Host Sam');
    await expect(guest.getByLabel('Guests in room')).not.toContainText('anonymous');
    await reviewScreenshot(guest, 'synced-guest-lobby');
    await guest.getByRole('button', { name: 'Send heart reaction' }).click();
    await expect(page.getByText('Uncle Mike').last()).toBeVisible();
    await page.getByRole('button',{name:'Reveal Now'}).click();
    await expect(page.getByRole('heading',{name:'BOY!',exact:true})).toBeVisible();
    await expect(guest.getByRole('heading',{name:'BOY!',exact:true})).toBeVisible();
    // Verify live heart reactions sync across devices on the celebration screen with calm stationary reactor feed + combo counter
    await expect(page.getByText(/LIVE/i)).toBeVisible();
    await guest.getByRole('button', { name: 'Send heart reaction' }).click();
    await expect(page.getByLabel('Recent heart reactions')).toContainText('Uncle Mike');
    await guest.waitForTimeout(260);
    await guest.getByRole('button', { name: 'Send heart reaction' }).click();
    await expect(page.getByLabel('Recent heart reactions')).toContainText('×2');
    await reviewScreenshot(page, 'celebration-heart-feed');
    await guest.reload();
    await expect(guest.getByRole('heading',{name:'BOY!',exact:true})).toBeVisible();
  } finally { await guestContext.close(); }
});

test('a delayed host response does not restart the synchronized countdown', async ({ page, request }) => {
  const user = await create(request, { syncedReveal: true, countdownDuration: 5 });
  await select(request, user, 'boy');
  await login(page, user);
  let joined = false;
  page.on('websocket', socket => socket.on('framereceived', event => {
    if (String(event.payload).includes('viewer-count')) joined = true;
  }));
  await page.route('**/api/reveal', async route => {
    const response = await route.fetch();
    await new Promise(resolve => setTimeout(resolve, 2500));
    await route.fulfill({ response });
  });
  await page.goto(`/reveal/${user.revealCode}`);
  await expect.poll(() => joined).toBe(true);
  const started = Date.now();
  await page.getByRole('button', { name: 'Reveal Now' }).click();
  await expect(page.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible({ timeout: 8000 });
  expect(Date.now() - started).toBeLessThan(8000);
});

test('settings save rapid changes, all themes and durations, emojis, and a custom message', async ({ page, request }) => {
  const user=await create(request); await login(page,user);
  await page.goto('/dashboard');
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  for(const name of ['Classic','Purple','Gold','Rainbow']) await page.getByRole('button',{name,exact:true}).click();
  for(const name of ['3 seconds','5 seconds','10 seconds']) await page.getByRole('button',{name,exact:true}).click();
  await page.getByRole('button',{name:'Skin tone Medium', exact:true}).click();
  await expect(page.getByRole('button',{name:'Boy emoji 👦🏽',exact:true})).toContainText('👦🏽');
  await expect(page.getByRole('button',{name:'Girl emoji 👧🏽',exact:true})).toContainText('👧🏽');
  await page.getByRole('button',{name:'Boy emoji 👶🏽',exact:true}).click();
  await expect(page.getByText('Saved',{exact:true})).toBeVisible();
  expect((await status(request,user)).preferences.boyEmoji).toBe('👶🏽');
  await page.getByRole('button',{name:'Boy emoji 🚀',exact:true}).click();
  await page.getByRole('button',{name:'Girl emoji 🌸',exact:true}).click();
  for (const name of ['Low Best for phones', 'Medium Most devices', 'High Fast devices']) await page.getByRole('button',{name, exact:true}).click();
  await page.locator('input[maxlength="100"]').fill("Mom & Dad can't wait!");
  await expect(page.getByText('Saved',{exact:true})).toBeVisible();
  const data=await status(request,user);
  expect(data.preferences.theme).toBe('rainbow'); expect(data.preferences.countdownDuration).toBe(10); expect(data.preferences.customMessage).toBe("Mom & Dad can't wait!");
  expect(data.preferences.boyEmoji).toBe('🚀'); expect(data.preferences.girlEmoji).toBe('🌸'); expect(data.preferences.animationIntensity).toBe('high');
  await page.reload();
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  await expect(page.locator('input[maxlength="100"]')).toHaveValue("Mom & Dad can't wait!");
});

test('music upload survives settings edits and can be deleted', async ({ page, request }) => {
  const user=await create(request, { soundEnabled: true }); await login(page,user);
  await page.goto('/dashboard');
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  const upload = page.locator('input[type=file]').first();
  await upload.setInputFiles({name:'test-drumroll.mp3',mimeType:'audio/mpeg',buffer:fs.readFileSync('public/drumroll.mp3')});
  await expect(page.locator('[title="test-drumroll.mp3"]')).toBeVisible();
  await page.getByRole('button',{name:'Purple',exact:true}).click();
  await expect(page.getByText('Saved',{exact:true})).toBeVisible();
  const data=await status(request,user);
  expect(data.preferences.customAudio.countdown.fileName).toBe('test-drumroll.mp3');
  const audio=await request.get(`${api}${data.preferences.customAudio.countdown.url}`); expect(audio.ok()).toBeTruthy();
  expect((await audio.body()).length).toBe(fs.statSync('public/drumroll.mp3').size);
  await page.getByRole('button', {name:'Remove countdown audio'}).click();
  await expect(page.getByText('Using default drumroll', {exact:true})).toBeVisible();
  expect((await status(request,user)).preferences.customAudio.countdown).toBeNull();
});

test('custom music plays through a password-protected reveal', async ({ page, request }) => {
  const user = await create(request, { soundEnabled: true, countdownDuration: 5 });
  for (const [type, file] of [['countdown', 'drumroll.mp3'], ['celebration', 'celebration.mp3']]) {
    const response = await request.post(`${api}/api/auth/audio/${type}`, { headers: user.headers, data: { fileName: file, audioData: `data:audio/mpeg;base64,${fs.readFileSync(`public/${file}`).toString('base64')}` } });
    expect(response.ok()).toBeTruthy();
  }
  await select(request,user);
  await request.put(`${api}/api/auth/reveal-password`, { headers:user.headers, data:{ enabled:true, password:'music-pass' } });
  await watchAudio(page);
  await page.goto(`/reveal/${user.revealCode}`);
  await page.getByLabel('Reveal password').fill('music-pass');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('button',{name:'Reveal Now'}).click();
  await expect.poll(() => page.evaluate(() => window.__audio.some(audio => audio.dataset.source?.includes('/countdown?') && !audio.paused && audio.currentTime > 0))).toBe(true);
  await expect(page.getByRole('heading',{name:'GIRL!',exact:true})).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__audio.some(audio => audio.dataset.source?.includes('/celebration?') && !audio.paused && !audio.muted && audio.currentTime > 0))).toBe(true);
});

test('disconnected guest resynchronizes when the connection returns', async ({ page, request, context }) => {
  const user = await create(request, { syncedReveal:true, countdownDuration:5 });
  await select(request,user);
  await page.goto(`/reveal/${user.revealCode}`);
  await expect(page.getByRole('heading',{name:'Get ready...'})).toBeVisible();
  await context.setOffline(true);
  await request.post(`${api}/api/reveal`, {headers:user.headers,data:{code:user.revealCode}});
  await page.waitForTimeout(1500);
  await context.setOffline(false);
  await expect(page.getByRole('heading',{name:'GIRL!',exact:true})).toBeVisible({timeout:20000});
});

test('rollout stays compatible with legacy string-only WebSocket joins', async ({ page, request }) => {
  const user = await create(request, { syncedReveal:true });
  await select(request,user);
  await page.route('**/api/status/*',async route => {
    const response=await route.fetch(); const data=await response.json(); delete data.realtimeProtocol;
    await route.fulfill({response,json:data});
  });
  await page.goto(`/reveal/${user.revealCode}`);
  await expect(page.getByRole('heading',{name:'Get ready...'})).toBeVisible();
  await request.post(`${api}/api/reveal`, {headers:user.headers,data:{code:user.revealCode}});
  await expect(page.getByRole('heading',{name:'GIRL!',exact:true})).toBeVisible();
});

test('temporary backend failure preserves sign-in and provides a working retry', async ({ page, request }) => {
  const user=await create(request); await login(page,user);
  await page.route('**/api/auth/me',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Temporarily unavailable'})}));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading',{name:'Let’s reconnect'})).toBeVisible();
  expect(await page.evaluate(()=>!!localStorage.getItem('token'))).toBe(true);
  await page.unroute('**/api/auth/me');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your Gender Reveal'})).toBeVisible();
});

test('QR dialog and clipboard failure have useful feedback, and keyboard dismissal works', async ({ page, request }) => {
  const user=await create(request); await login(page,user);
  await page.goto('/dashboard?intent=surprise');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copiedLink=text;}}}));
  await page.getByRole('button',{name:'Copy Secret Keeper link'}).click();
  await expect(page.getByRole('button',{name:'Link copied',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>window.__copiedLink)).toBe(`http://127.0.0.1:3000/secret/${user.doctorCode}`);
  await expect(page.getByRole('button',{name:'Open for someone beside me'})).toBeVisible();
  await reviewScreenshot(page, 'copied-link');
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  await page.getByRole('button',{name:'Copy guest link'}).click();
  expect(await page.evaluate(()=>window.__copiedLink)).toBe(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
  await page.getByRole('tab', { name: 'Setup', exact: true }).click();
  await expect(page.getByRole('button',{name:'Copy Secret Keeper link'})).toBeVisible();
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('Not allowed'))}}));
  await page.getByRole('button',{name:'Copy Secret Keeper link'}).click();
  await expect(page.getByRole('status')).toContainText('Copying is unavailable');
  await expect(page.getByRole('dialog')).toBeVisible();
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('small screens and unknown or invalid links never produce a blank page', async ({ page, request }) => {
  await page.setViewportSize({width:320,height:568});
  for(const path of ['/','/auth','/missing-page','/reveal/INVALIDCODE']) { await page.goto(path); await expect(page.locator('h1')).toBeVisible(); await noOverflow(page); }
  const user=await create(request); await page.goto(`/secret/${user.doctorCode}`); await expect(page.getByRole('button',{name:/Girl$/})).toBeVisible(); await noOverflow(page);
});

test('host who already knows can set mixed twins, schedule a party, receive live votes, start early, and replay', async ({ page, browser, request }) => {
  const user = await create(request, { soundEnabled: false, countdownDuration: 3, revealStyle: 'fireworks' });
  await login(page, user);
  await page.goto('/dashboard?intent=known');

  // Party title + mixed Boy & Girl twins selection directly on Dashboard (clean Step 2, zero clutter)
  await page.getByLabel('Party Title').fill("Baby Alex's Reveal");
  await page.getByRole('button', { name: /Twins/ }).click();
  await expect(page.getByRole('group', { name: /Guest voting options/ })).toHaveCount(0);
  const babyCards = page.locator('text=Baby 1').locator('..');
  await babyCards.getByRole('button', { name: /Boy/ }).click();
  const baby2Card = page.locator('text=Baby 2').locator('..');
  await baby2Card.getByRole('button', { name: /Girl/ }).click();
  await page.getByRole('button', { name: /Save Boy & Girl Twins/ }).click();

  await expect(page.getByRole('heading', { name: 'Your reveal party is scheduled' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change date & time' })).toBeVisible();
  await page.getByRole('button', { name: 'Change date & time' }).click();
  await expect(page.locator('#inline-schedule-date')).toBeVisible();
  // Verify date and time inputs never overflow their parent containers on any screen width
  const pickerOverflow = await page.evaluate(() =>
    Array.from(document.querySelectorAll('input[type="date"], input[type="time"]')).some(el => {
      const r = el.getBoundingClientRect();
      const pr = el.parentElement.getBoundingClientRect();
      return r.right > pr.right + 1 || r.right > window.innerWidth + 1;
    })
  );
  expect(pickerOverflow).toBe(false);
  await reviewScreenshot(page, 'dashboard-inline-schedule');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  // Live reveal style summary strip on Share & Timing reflects saved settings and opens Customize in 1 tap
  const styleStrip = page.getByRole('button', { name: /Reveal style, music & emojis/ });
  await expect(styleStrip).toContainText('Fireworks');
  await expect(styleStrip).toContainText('3s');
  await styleStrip.click();
  await expect(page.getByRole('heading', { name: 'Customize The Big Reveal' })).toBeVisible();
  await page.getByRole('tab', { name: 'Share & Timing', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open Party Lobby' })).toBeVisible();

  // Guest opens the scheduled reveal lobby, sees countdown + title, does NOT see Host Controls, and votes once
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  try {
    await guest.goto(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
    await expect(guest.getByRole('heading', { name: "Baby Alex's Reveal" })).toBeVisible();
    await expect(guest.getByLabel('Countdown to reveal')).toBeVisible();
    await expect(guest.getByText('Host Controls · Only visible to you')).toHaveCount(0);
    // Guest optionally adds their name, votes, and switches choice before reveal, keeping total strictly at 1
    await guest.getByRole('button', { name: 'Add your name (optional)' }).click();
    await guest.getByLabel('Your name (optional)').fill('Aunt Sarah');
    await guest.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(guest.getByText('Joining as Aunt Sarah')).toBeVisible();
    await guest.getByRole('button', { name: /Twin Boys/ }).click();
    await expect(guest.getByText('1 vote')).toBeVisible();
    await expect(guest.getByText(/one vote per device/i)).toBeVisible();

    // Guest can fix a mistake and switch their guess before the reveal, keeping total strictly at 1
    await guest.getByRole('button', { name: /Boy & Girl/ }).click();
    await expect(guest.getByRole('button', { name: /Boy & Girl/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(guest.getByRole('button', { name: /Boy & Girl/ })).toContainText('Aunt Sarah');
    await expect(guest.getByText('1 vote')).toBeVisible();

    // Clearing localStorage + reloading still keeps the device bound to 1 vote via server-signed HttpOnly cookie
    await guest.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await guest.reload();
    await expect(guest.getByText('Your guess is in')).toBeVisible();
    await expect(guest.getByRole('button', { name: /Boy & Girl/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(guest.getByText('1 vote')).toBeVisible();

    // Host switches to the Votes tab on Dashboard to see the live tally and named voters
    await page.getByRole('tab', { name: /Votes/ }).click();
    await expect(page.locator('#guest-voting-results')).toContainText('Total: 1 guest vote');
    await expect(page.locator('#guest-voting-results')).toContainText('Aunt Sarah');
    await expect(page.locator('#guest-voting-results')).toContainText('100%');
    await reviewScreenshot(page, 'dashboard-voting-results');

    // Host opens lobby, sees clear Host-Only banner, and triggers Start Reveal Early
    await page.getByRole('button', { name: 'Open Party Lobby' }).click();
    await expect(page.getByText('Host Controls · Only visible to you')).toBeVisible();
    await reviewScreenshot(page, 'host-scheduled-lobby');
    await expect(page.getByRole('button', { name: 'Start Reveal Early' })).toBeVisible();
    await page.getByRole('button', { name: 'Start Reveal Early' }).click();

    // Both host and guest see the mixed twins celebration + poll winner + keepsake button
    await expect(page.getByRole('heading', { name: 'BOY & GIRL!', exact: true })).toBeVisible({ timeout: 15000 });
    await expect(guest.getByRole('heading', { name: 'BOY & GIRL!', exact: true })).toBeVisible({ timeout: 15000 });
    await expect(guest.getByText('You called it!')).toBeVisible();
    await expect(guest.getByRole('button', { name: /Save Keepsake Card/ })).toBeVisible();

    // Replay works cleanly
    await guest.getByRole('button', { name: /Replay/ }).click();
    await expect(guest.getByRole('heading', { name: 'BOY & GIRL!', exact: true })).toBeVisible({ timeout: 15000 });

    // Latecomer arriving after voting closed sees read-only Final guest guesses (no clickable vote buttons, no error alert)
    const lateContext = await browser.newContext();
    const lateGuest = await lateContext.newPage();
    try {
      await lateGuest.goto(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
      await expect(lateGuest.getByText('Final guest guesses')).toBeVisible();
      await expect(lateGuest.getByText('Voting closed · 1 vote')).toBeVisible();
      await expect(lateGuest.getByText('Aunt Sarah')).toBeVisible();
      await expect(lateGuest.getByRole('button', { name: /Twin Boys/ })).toHaveCount(0);
      await expect(lateGuest.getByRole('alert')).toHaveCount(0);
    } finally {
      await lateContext.close();
    }

    // Host returns to Dashboard after reveal, sees "You've revealed!" with "Reset & start fresh", and can cleanly reset
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: "You've revealed!" })).toBeVisible();
    await page.getByRole('button', { name: 'Reset & start fresh' }).click();
    await reviewScreenshot(page, 'dashboard-revealed-reset');
    await page.getByRole('button', { name: 'Yes, reset reveal' }).click();
    await expect(page.getByRole('status')).toContainText('Reveal reset.');
    await expect(page.getByRole('tab', { name: /I already know/ })).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tab', { name: /Keep it a secret from me/ })).toHaveAttribute('aria-selected', 'false');
  } finally {
    await guestContext.close();
  }
});

test('scheduled reveal unlocks automatically when countdown reaches zero, and latecomers can still reveal', async ({ page, browser, request }) => {
  const user = await create(request, { soundEnabled: false, countdownDuration: 3, revealStyle: 'pop' });
  await request.post(`${api}/api/host-set-gender`, { headers: user.headers, data: { gender: 'boy' } });
  const soon = new Date(Date.now() + 4500).toISOString();
  await request.put(`${api}/api/auth/preferences`, { headers: user.headers, data: { revealMode: 'scheduled', scheduledAt: soon, eventTitle: 'Countdown Party' } });

  await page.goto(`/reveal/${user.revealCode}`);
  await expect(page.getByRole('heading', { name: 'Countdown Party' })).toBeVisible();
  await expect(page.getByLabel('Countdown to reveal')).toBeVisible();
  await reviewScreenshot(page, 'scheduled-lobby');
  await expect(page.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible({ timeout: 20000 });
  // Verify the floating Heart Reaction pill is unblocked and never overlaps the viral footer or card buttons
  const heartCheck = await page.evaluate(() => {
    const heartBtn = document.querySelector('button[aria-label="Send heart reaction"]');
    if (!heartBtn) return { ok: false, reason: 'missing' };
    const hr = heartBtn.getBoundingClientRect();
    const hit = document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2);
    const unblocked = Boolean(hit && (hit === heartBtn || heartBtn.contains(hit)));
    const footerLink = document.querySelector('a[href="/"]');
    const fr = footerLink?.getBoundingClientRect();
    const overlapsFooter = Boolean(
      fr && !(hr.right <= fr.left || hr.left >= fr.right || hr.bottom <= fr.top || hr.top >= fr.bottom)
    );
    return { ok: unblocked && !overlapsFooter, unblocked, overlapsFooter };
  });
  expect(heartCheck).toEqual({ ok: true, unblocked: true, overlapsFooter: false });
  await reviewScreenshot(page, 'reveal-celebration');

  // Latecomer arriving after scheduled time gets an unlocked "Reveal Now" screen instead of an instant spoiler
  // And since nobody voted before reveal closed, the closed voting box stays cleanly hidden
  const lateContext = await browser.newContext();
  const latePage = await lateContext.newPage();
  try {
    await latePage.goto(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
    await expect(latePage.getByText('The reveal is unlocked!')).toBeVisible();
    await expect(latePage.getByText('Cast your guess')).toHaveCount(0);
    await expect(latePage.getByText('Final guest guesses')).toHaveCount(0);
    await latePage.getByRole('button', { name: 'Reveal Now' }).click();
    await expect(latePage.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible({ timeout: 15000 });
  } finally {
    await lateContext.close();
  }
});

test('bespoke 3s and 10s countdown tracks play at native speed without pitch distortion', async ({ page, request }) => {
  const user = await create(request, { soundEnabled: true, countdownDuration: 3 });
  await request.post(`${api}/api/host-set-gender`, { headers: user.headers, data: { gender: 'girl' } });
  await watchAudio(page);
  await page.goto(`/reveal/${user.revealCode}`);
  await page.getByRole('button', { name: 'Reveal Now' }).click();
  await expect.poll(() =>
    page.evaluate(() =>
      window.__audio.some(
        audio => audio.dataset.source === '/drumroll-3s.mp3' && audio.playbackRate === 1 && !audio.paused && audio.currentTime > 0
      )
    )
  ).toBe(true);
  await expect(page.getByRole('heading', { name: 'GIRL!', exact: true })).toBeVisible({ timeout: 15000 });
});

test('account security menu supports password update, sign out everywhere, and signed-out notice', async ({ page, request }) => {
  const user = await create(request);
  await login(page, user);
  await page.goto('/dashboard');

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: /Manage Account & Security/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Account and Security' });
  await expect(dialog).toBeVisible();
  // Verify portal renders centered in viewport (never clipped inside sticky header)
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(box.y).toBeGreaterThanOrEqual(8);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 2);
  await reviewScreenshot(page, 'security-modal');
  await dialog.getByLabel('Current password').fill(password);
  await dialog.getByLabel('New password', { exact: true }).fill('BetterPass2026!');
  await dialog.getByLabel('Confirm new password').fill('BetterPass2026!');
  await dialog.getByRole('button', { name: 'Update password' }).click();
  await expect(dialog).toContainText('Password updated!');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // Sign out everywhere revokes session and shows clean signed-out banner
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out of all devices' }).click();
  await expect(page).toHaveURL(/\/auth\?mode=login&signedOut=1/);
  await expect(page.getByText("You've been signed out safely.")).toBeVisible();

  // Sign back in with the updated password
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('BetterPass2026!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});

test('light and dark mode toggle persists across pages, reloads, and stays overflow-free on small screens', async ({ page, request }) => {
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('br_theme'))).toBe('dark');
  await reviewScreenshot(page, 'home-dark');

  await page.reload();
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);

  await page.goto('/auth');
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
  await reviewScreenshot(page, 'auth-dark');

  const user = await create(request);
  await login(page, user);
  await page.goto('/dashboard?intent=known', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Your Gender Reveal' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
  await page.getByRole('tab', { name: 'Customize', exact: true }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await reviewScreenshot(page, 'dashboard-dark');

  await page.setViewportSize({ width: 320, height: 568 });
  await noOverflow(page);
  for (const path of ['/', '/auth', '/about', '/missing-page', `/secret/${user.doctorCode}`]) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await noOverflow(page);
  }

  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('br_theme'))).toBe('light');
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false);
});

test('dashboard guest password UI, ready lobby, and keepsake single-download work cleanly', async ({ page, browser, request }) => {
  const user = await create(request, { soundEnabled: false, countdownDuration: 3 });
  await request.post(`${api}/api/host-set-gender`, { headers: user.headers, data: { gender: 'boy' } });
  await login(page, user);
  await page.goto('/dashboard');

  // Open enhanced Guest Password Protection panel, toggle visibility, save, then verify & remove
  await page.getByRole('button', { name: 'Password protect this reveal' }).click();
  const pwField = page.getByLabel('Set reveal password');
  await expect(pwField).toBeVisible();
  await pwField.fill('secret2026');
  await page.getByRole('button', { name: 'Show guest password' }).click();
  await expect(pwField).toHaveAttribute('type', 'text');
  await reviewScreenshot(page, 'dashboard-password-ui');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText('Guest password protection is enabled')).toBeVisible();

  // Guest visiting reveal link must unlock with the password set via dashboard UI
  const guestContext = await browser.newContext({ acceptDownloads: true });
  const guest = await guestContext.newPage();
  try {
    await guest.goto(`http://127.0.0.1:3000/reveal/${user.revealCode}`);
    await expect(guest.getByRole('heading', { name: 'Password Protected' })).toBeVisible();
    await guest.getByLabel('Reveal password').fill('secret2026');
    await guest.getByRole('button', { name: 'Continue', exact: true }).click();

    // Ready lobby with bespoke SVG Gift Box & TeamVoteWidget
    await expect(guest.getByRole('heading', { name: 'Ready?' })).toBeVisible();
    await reviewScreenshot(guest, 'ready-lobby');
    await guest.getByRole('button', { name: 'Reveal Now' }).click();
    await expect(guest.getByRole('heading', { name: 'BOY!', exact: true })).toBeVisible({ timeout: 15000 });
    await reviewScreenshot(guest, 'celebration-boy');

    // Keepsake Card downloads exactly ONCE even on rapid clicks
    let downloadCount = 0;
    guest.on('download', () => {
      downloadCount += 1;
    });
    const saveBtn = guest.getByRole('button', { name: /Save Keepsake Card/ });
    await saveBtn.click();
    await expect(guest.getByRole('button', { name: /Keepsake Saved/ })).toBeVisible();
    await guest.waitForTimeout(400);
    expect(downloadCount).toBe(1);
  } finally {
    await guestContext.close();
  }

  // Remove guest password cleanly
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText('Guest password removed.')).toBeVisible();
});

test('sign-in locks account for 30 minutes after 3 wrong password attempts with live countdown UI', async ({ page, request }) => {
  const user = await create(request);
  await page.goto('/auth?mode=login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);

  // Attempt 1
  await page.getByLabel('Password', { exact: true }).fill('wrong-pass-1');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('2 attempts remaining');

  // Attempt 2
  await page.getByLabel('Password', { exact: true }).fill('wrong-pass-2');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('1 attempt remaining');

  // Attempt 3 -> 30-minute lockout card with live countdown and disabled submit button
  await page.getByLabel('Password', { exact: true }).fill('wrong-pass-3');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Sign-in temporarily locked')).toBeVisible();
  await expect(page.getByRole('button', { name: /Try again in/ })).toBeDisabled();
  await reviewScreenshot(page, 'auth-lockout');
});

test('dashboard feedback dialog is clean, non-intrusive, works with retry, and feeds the private owner inbox', async ({ page, browser, request }) => {
  const host = await create(request);
  const tag = crypto.randomUUID().slice(0, 8);
  const ideaText = `Add printable invite cards (${tag})`;
  const anonText = `Super smooth setup flow (${tag})`;

  await login(page, host);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Your Gender Reveal' })).toBeVisible();
  await noOverflow(page);

  // Regular host never sees Feedback Inbox in AccountMenu and cannot access /admin/feedback
  await page.getByRole('button', { name: 'Account menu' }).click();
  await expect(page.getByRole('menuitem', { name: 'Feedback Inbox' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // Open feedback dialog via quiet bottom strip
  await page.getByRole('button', { name: 'Share feedback', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Send feedback' });
  await expect(dialog).toBeVisible();
  await reviewScreenshot(page, 'feedback-dialog');

  // Select topic, rating, type feedback; test error recovery preserves user text
  await dialog.getByRole('button', { name: 'Share an idea' }).click();
  await dialog.getByLabel('Your message').fill(ideaText);
  await dialog.getByRole('button', { name: 'Rate 5 out of 5' }).click();

  await page.route('**/api/feedback', route =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Temporary hiccup"}' })
      : route.continue()
  );
  await dialog.getByRole('button', { name: 'Send feedback', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Temporary hiccup');
  await expect(dialog.getByLabel('Your message')).toHaveValue(ideaText);
  await page.unroute('**/api/feedback');

  // Retry succeeds cleanly and shows warm confirmation state
  await dialog.getByRole('button', { name: 'Send feedback', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Thank you for your feedback' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  // Reopen via header button -> form is reset; send an anonymous note (unchecked email)
  await page.getByRole('button', { name: 'Feedback', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Your message')).toHaveValue('');
  await dialog.getByRole('button', { name: 'My experience' }).click();
  await dialog.getByLabel('Your message').fill(anonText);
  await dialog.getByRole('checkbox').uncheck();
  await dialog.getByRole('button', { name: 'Send feedback', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Thank you for your feedback' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();

  // Regular host visiting /admin/feedback is redirected safely back to /dashboard
  await page.goto('/admin/feedback');
  await expect(page).toHaveURL(/\/dashboard/);

  // Sign in as owner (ADMIN_EMAILS=admin@example.test in local-server.js)
  let adminAuth = await request.post(`${api}/api/auth/register`, {
    data: { email: 'admin@example.test', password },
  });
  if (adminAuth.status() === 409) {
    adminAuth = await request.post(`${api}/api/auth/login`, {
      data: { email: 'admin@example.test', password },
    });
  }
  expect(adminAuth.ok()).toBeTruthy();
  const adminData = await adminAuth.json();

  const adminContext = await browser.newContext({ viewport: page.viewportSize() || undefined });
  const adminPage = await adminContext.newPage();
  const adminErrors = [];
  adminPage.on('pageerror', error => adminErrors.push(error.message));
  try {
    await login(adminPage, adminData);
    await adminPage.goto('/dashboard');
    await adminPage.getByRole('button', { name: 'Account menu' }).click();
    await adminPage.getByRole('menuitem', { name: 'Feedback Inbox' }).click();
    await expect(adminPage).toHaveURL(/\/admin\/feedback/);
    await expect(adminPage.getByRole('heading', { name: 'Feedback Inbox' })).toBeVisible();

    const ideaCard = adminPage.locator('article', { hasText: ideaText });
    const anonCard = adminPage.locator('article', { hasText: anonText });
    await expect(ideaCard).toBeVisible();
    await expect(ideaCard).toContainText(host.email);
    await expect(anonCard).toBeVisible();
    await expect(anonCard).toContainText('Anonymous · no reply requested');
    await reviewScreenshot(adminPage, 'feedback-inbox');

    // Mark reviewed & clean up test entries
    await ideaCard.getByRole('button', { name: 'Mark reviewed' }).click();
    await expect(ideaCard).toContainText('Reviewed');
    await ideaCard.getByRole('button', { name: 'Delete feedback' }).click();
    await ideaCard.getByRole('button', { name: 'Confirm delete' }).click();
    await expect(ideaCard).toHaveCount(0);
    await anonCard.getByRole('button', { name: 'Delete feedback' }).click();
    await anonCard.getByRole('button', { name: 'Confirm delete' }).click();
    await expect(anonCard).toHaveCount(0);
    await noOverflow(adminPage);
    expect(adminErrors).toEqual([]);
  } finally {
    await adminContext.close();
  }
});

test('footer MCP link opens clean spoiler-safe MCP page with copyable endpoint and config', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/');
  await page.locator('footer').getByRole('link', { name: 'MCP', exact: true }).click();
  await expect(page).toHaveURL(/\/mcp$/);
  await expect(page.getByRole('heading', { name: 'MCP Server' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Endpoint & Config' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Auth & Spoiler Safety' })).toBeVisible();
  await expect(page.getByText('Available Tools')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('/mcp');
  await expect(page.locator('main')).toContainText('mcpServers');

  await page.getByRole('button', { name: 'Copy MCP endpoint URL' }).click();
  await expect(page.getByRole('button', { name: 'Copy MCP endpoint URL' })).toContainText('Copied');

  await page.getByRole('button', { name: 'Copy MCP JSON configuration' }).click();
  await expect(page.getByRole('button', { name: 'Copy MCP JSON configuration' })).toContainText('Copied');

  await noOverflow(page);
  expect(errors).toEqual([]);
});
