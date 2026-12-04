import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { demoProducts, demoMarkets, demoPriceReports } from '../src/fixtures/demoCatalog.js';
import { setEmulatorAdmin } from '../../server/scripts/emulator-admin-helper.mjs';

Object.assign(process.env, { VITE_AUTH_EMULATOR_PORT: '9199', VITE_FIRESTORE_EMULATOR_PORT: '8180', VITE_DATA_MODE: 'live', VITE_USE_EMULATORS: 'true', VITE_FIREBASE_PROJECT_ID: 'demo-presyonatin-tests', VITE_FIREBASE_API_KEY: 'local-emulator-only', VITE_FIREBASE_AUTH_DOMAIN: 'demo-presyonatin-tests.firebaseapp.com', VITE_FIREBASE_APP_ID: 'local-test' });
await mkdir('.qa', { recursive: true });
const environment = await initializeTestEnvironment({ projectId: 'demo-presyonatin-tests', firestore: { host: '127.0.0.1', port: 8180, rules: await readFile('firestore.rules', 'utf8') } });
const server = await createServer({ configFile: 'client/vite.config.js', envDir: false, server: { host: '127.0.0.1', port: 5175, strictPort: true } });
let browser;
let socket;
const browserErrors = [];
const results = [];
try {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    for (const { id, ...data } of demoProducts) await setDoc(doc(db, 'products', id), data);
    for (const { id, ...data } of demoMarkets) await setDoc(doc(db, 'markets', id), data);
    for (const report of demoPriceReports.filter((item) => item.status === 'approved')) {
      const { productId, marketId, priceCentavos, quantity, unit, sourceReportId } = report;
      await setDoc(doc(db, 'publicPriceReports', report.id), { productId, marketId, priceCentavos, quantity, unit, sourceReportId, observedAt: Timestamp.fromDate(new Date(report.observedAt)), publishedAt: Timestamp.fromDate(new Date(report.publishedAt)) });
    }
  });
  await server.listen();
  browser = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--in-process-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${path.resolve('.qa', `browser-${Date.now()}`)}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome did not expose a debugging endpoint.')), 15000);
    browser.once('error', (error) => { clearTimeout(timer); reject(error); });
    browser.stderr.on('data', (chunk) => { const match = chunk.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 0;
  const calls = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) { const pending = calls.get(message.id); if (pending) { clearTimeout(pending.timer); calls.delete(message.id); message.error ? pending.reject(new Error(JSON.stringify(message.error))) : pending.resolve(message.result); } }
    if (message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  };
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => { calls.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
      calls.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const command = (method, params) => send(method, params, sessionId);
  await command('Page.enable'); await command('Runtime.enable');
  async function evaluate(expression) {
    const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async function waitFor(expression, label = expression) {
    const until = Date.now() + 15000;
    while (Date.now() < until) { if (await evaluate(expression)) return; await new Promise((resolve) => setTimeout(resolve, 100)); }
    throw new Error(`Browser wait failed: ${label}\n${await evaluate('document.body.innerText')}`);
  }
  async function navigate(route, expression = 'document.querySelector("h1") && !document.body.innerText.includes("Checking your account")') {
    if (await evaluate('location.origin === "http://127.0.0.1:5175"')) {
      await evaluate(`(() => { history.pushState({}, '', ${JSON.stringify(route)}); dispatchEvent(new PopStateEvent('popstate')); })()`);
    } else await command('Page.navigate', { url: `http://127.0.0.1:5175${route}` });
    await new Promise((resolve) => setTimeout(resolve, 100));
    await waitFor(`location.pathname === ${JSON.stringify(route)} && (${expression})`, route);
  }
  async function fill(selector, value) {
    await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('Missing field: ' + ${JSON.stringify(selector)}); const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  }
  async function clickText(text, selector = 'button') {
    await waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(el => el.textContent.trim() === ${JSON.stringify(text)} && !el.disabled)`, text);
    await evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.textContent.trim() === ${JSON.stringify(text)}); if (!el) throw new Error('Missing action: ' + ${JSON.stringify(text)}); el.click(); })()`);
  }
  function pass(label) { results.push(label); console.log('PASS:', label); }
  async function screen(name) { const shot = await command('Page.captureScreenshot', { format: 'png' }); await writeFile(`.qa/${name}.png`, Buffer.from(shot.data, 'base64')); }
  async function widthCheck(route, width) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await navigate(route);
    await waitFor('!document.body.innerText.includes("Loading") && !document.body.innerText.includes("Checking your account")');
    const overflow = await evaluate('document.documentElement.scrollWidth > window.innerWidth + 1');
    if (overflow) {
      const elements = await evaluate('[...document.querySelectorAll("body *")].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>({tag:el.tagName,cls:el.className,width:el.getBoundingClientRect().width,text:el.textContent.slice(0,60)}))');
      throw new Error(`Overflow ${route} at ${width}: ${JSON.stringify(elements)}`);
    }
  }
  const email = `browser-${Date.now()}@example.test`;
  const resetConfirmation = 'If an account exists for this email, you’ll receive a reset link. Check your inbox and spam folder.';
  async function checkResetNavigation(profilePath = null) {
    assert.equal(await evaluate('document.querySelector("#email").value'), profilePath ? email : '');
    assert.equal(await evaluate('document.querySelector(".reset-navigation a").getAttribute("href")'), profilePath || '/sign-in');
    assert.equal(await evaluate('document.querySelector(".reset-navigation a").textContent'), profilePath ? 'Back to profile' : 'Back to sign in');
    assert.equal(await evaluate('document.querySelector(".auth-heading h1").textContent'), 'Reset password');
    assert.equal(await evaluate('document.querySelector(".auth-heading p").textContent'), 'We’ll send a reset link to your email.');
    assert.equal(await evaluate('!!document.querySelector(".auth-heading .eyebrow")'), false);
    assert.equal(await evaluate('document.querySelector(".auth-back").getAttribute("href")'), '/products');
    assert.equal(await evaluate('document.querySelectorAll(".account-links, .auth-help").length'), 0);
    assert.equal(await evaluate('document.querySelector(".reset-password-form button").textContent'), 'Send reset link');
  }
  async function checkProfile(role, savedName) {
    const nav = role === 'admin' ? '.admin-nav' : '.user-nav';
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('${nav} a')].slice(0, 2).map(el => el.textContent)`), ['Overview', 'Profile']);
    assert.equal(await evaluate(`document.querySelector('${nav} [aria-current=page]').textContent`), 'Profile');
    assert.equal(await evaluate('document.querySelector(".profile-heading p").textContent'), 'Update your name and account settings.');
    assert.equal(await evaluate('!!document.querySelector(".profile-heading .eyebrow")'), false);
    assert.equal(await evaluate('document.querySelector("#profile-email").readOnly'), true);
    assert.equal(await evaluate('document.querySelector("#profile-email").value'), email);
    assert.equal(await evaluate('document.querySelector("#displayName").value'), savedName);
    assert.equal(await evaluate('document.querySelector("#displayName").placeholder'), 'Enter your display name');
    assert.equal(await evaluate('document.querySelector(".profile-form button").disabled'), true);
    await fill('#displayName', savedName + ' ');
    assert.equal(await evaluate('document.querySelector(".profile-form button").disabled'), true);
    await fill('#displayName', ''); await clickText('Save profile');
    await waitFor('!!document.querySelector("#displayName-error")');
    assert.equal(await evaluate('document.activeElement.id'), 'displayName');
    await fill('#displayName', savedName);
    assert.equal(await evaluate('document.querySelector(".profile-form button").disabled'), true);
    assert.equal(await evaluate('document.querySelector(".profile-security h2").textContent'), 'Account security');
    assert.equal(await evaluate('document.querySelector(".profile-security a").getAttribute("href")'), '/reset-password');
    assert.equal(await evaluate('document.querySelector(".profile-settings").lastElementChild.className'), 'profile-sign-out');
    pass(`${role} profile: shared layout, navigation order, saved name, read-only email, change detection, validation and separate account actions`);
  }
  const password = 'Local-test-123!';
  for (const width of [360, 390, 768, 1024, 1440]) {
    for (const route of ['/sign-in', '/create-account', '/reset-password']) await widthCheck(route, width);
    if ([390, 1440].includes(width)) { await navigate('/sign-in', '!!document.querySelector("#email")'); await screen(`auth-sign-in-${width}`); }
  }
  await widthCheck('/sign-in', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 1'), false);
  await evaluate('document.documentElement.style.fontSize = ""');
  pass('auth cards reflow across five widths and 320px with 200% text');
  await navigate('/reset-password', '!!document.querySelector("#email")');
  await checkResetNavigation();
  await clickText('Send reset link');
  await waitFor('!!document.querySelector("#email-error")');
  assert.equal(await evaluate('document.activeElement.id'), 'email');
  await fill('#email', 'not-an-email'); await clickText('Send reset link');
  assert.equal(await evaluate('document.querySelector("#email").getAttribute("aria-invalid")'), 'true');
  await fill('#email', `unknown-${Date.now()}@example.test`); await clickText('Send reset link');
  await waitFor(`document.body.innerText.includes(${JSON.stringify(resetConfirmation)})`);
  for (const width of [390, 1440]) { await widthCheck('/reset-password', width); await screen(`reset-guest-${width}`); }
  await widthCheck('/reset-password', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 1'), false);
  await evaluate('document.documentElement.style.fontSize = ""');
  await evaluate('document.querySelector(".reset-navigation a").click()');
  await waitFor('location.pathname === "/sign-in"');
  pass('guest reset: exclusive sign-in navigation, email validation/focus, neutral unknown-account confirmation and narrow reflow');
  await navigate('/create-account', '!!document.querySelector("#email")');
  await clickText('Create account');
  await waitFor('!!document.querySelector("#displayName-error")');
  assert.equal(await evaluate('document.activeElement.id'), 'displayName'); pass('signup required-field errors and focus');
  await fill('#displayName', 'Browser reviewer'); await fill('#email', email); await fill('#password', password); await clickText('Create account');
  await waitFor('location.pathname === "/profile" && [...document.querySelectorAll("button")].some(el => el.textContent === "Save profile")');
  await checkProfile('member', 'Browser reviewer');
  await fill('#displayName', 'Updated reviewer'); await clickText('Save profile'); await waitFor('document.body.innerText.includes("Profile saved.")'); pass('signup and profile update in browser');
  assert.equal(await evaluate('document.querySelector(".profile-form button").disabled'), true);
  for (const width of [390, 1440]) { await widthCheck('/profile', width); await screen(`member-profile-${width}`); }
  await evaluate('document.querySelector(".profile-security a").click()');
  await waitFor('location.pathname === "/reset-password" && !!document.querySelector("#email")');
  await checkResetNavigation('/profile');
  // Delay only the reset request in this browser to exercise repeated submits safely.
  await evaluate(`(() => {
    const originalFetch = window.fetch;
    window.resetRequestTest = { count: 0, originalFetch, release: null, failure: null };
    window.fetch = (input, ...args) => {
      if (!String(input?.url || input).includes('accounts:sendOobCode')) return originalFetch(input, ...args);
      const state = window.resetRequestTest;
      state.count++;
      if (state.failure) return Promise.resolve(new Response(JSON.stringify({ error: { message: state.failure } }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
      return new Promise((resolve, reject) => { state.release = () => originalFetch(input, ...args).then(resolve, reject); });
    };
    const form = document.querySelector('.reset-password-form');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  })()`);
  await waitFor('window.resetRequestTest.count === 1 && !!window.resetRequestTest.release');
  assert.equal(await evaluate('document.querySelector(".reset-password-form button").textContent'), 'Sending reset link…');
  assert.equal(await evaluate('document.querySelector("#email").matches(":disabled")'), true);
  await evaluate('document.querySelector(".reset-password-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))');
  assert.equal(await evaluate('window.resetRequestTest.count'), 1);
  await evaluate('window.resetRequestTest.release()');
  await waitFor(`document.body.innerText.includes(${JSON.stringify(resetConfirmation)})`);
  assert.equal(await evaluate('document.querySelector(".reset-password-form button").disabled'), false);
  await evaluate('window.resetRequestTest.failure = "TOO_MANY_ATTEMPTS_TRY_LATER"');
  await clickText('Send reset link');
  await waitFor('document.body.innerText.includes("Too many attempts.")');
  assert.equal(await evaluate('document.querySelector(".form-notice").getAttribute("role")'), 'alert');
  await evaluate('window.resetRequestTest.failure = "INVALID_EMAIL"');
  await clickText('Send reset link');
  await waitFor('!!document.querySelector("#email-error") && document.activeElement.id === "email"');
  await evaluate('window.fetch = window.resetRequestTest.originalFetch; delete window.resetRequestTest');
  await fill('#email', email);
  for (const width of [360, 390, 768, 1024, 1440]) {
    await widthCheck('/reset-password', width);
    if ([390, 1440].includes(width)) await screen(`reset-member-${width}`);
  }
  await evaluate('document.querySelector(".reset-navigation a").click()');
  await waitFor('location.pathname === "/profile" && !!document.querySelector("#displayName")');
  pass('member reset: email prefill, correct back link, sending state, duplicate prevention, real reset, simulated backend errors and responsive layout');
  await navigate('/basket', '!!document.querySelector(".basket-search input")');
  await fill('.basket-search input', 'rice'); await waitFor('!!document.querySelector(".basket-search-results button")');
  await evaluate('document.querySelector(".basket-search-results button").click()');
  await clickText('Save to account'); await waitFor('document.body.innerText.includes("Basket saved to your account")');
  await command('Page.reload'); await waitFor('!!document.querySelector(".basket-search input")');
  assert.equal(await evaluate('document.querySelectorAll(".basket-item").length'), 0);
  await clickText('Load saved basket'); await waitFor('document.body.innerText.includes("Replace this draft")'); await clickText('Replace draft');
  assert.equal(await evaluate('document.querySelectorAll(".basket-item").length'), 1); pass('explicit saved basket load/save and reload persistence');
  await navigate('/submit', '!!document.querySelector("#productId")');
  await fill('#productId', 'rice-well-milled-1kg'); await fill('#marketId', 'demo-north'); await fill('#price', '0'); await fill('#observedAt', '2026-11-28T09:00'); await clickText('Submit for review');
  await waitFor('!!document.querySelector("#price-error")'); assert.equal(await evaluate('document.activeElement.id'), 'price');
  await fill('#price', '53.25'); await clickText('Submit for review'); await waitFor('document.body.innerText.includes("Your report was submitted")');
  await navigate('/my-submissions', 'document.body.innerText.includes("Status: pending")'); pass('submission errors, success, and pending history');

  await widthCheck('/my-submissions', 1440);
  await waitFor('!!document.querySelector(".user-report")');
  await evaluate('document.querySelector(".user-report").click()');
  await waitFor('!!document.querySelector(".user-detail-card")');
  assert.equal(await evaluate('document.querySelector(".user-detail-card").innerText.includes("Status: pending")'), true);
  assert.equal(await evaluate('document.activeElement.id'), 'detail-title');
  assert.equal(await evaluate('document.querySelector(".user-sidebar").getBoundingClientRect().right === document.querySelector(".user-detail").getBoundingClientRect().left && !document.querySelector(".user-feed")'), true);
  await clickText('Back to reports');
  await waitFor('!!document.querySelector(".user-report")');
  assert.equal(await evaluate('document.querySelector(".user-feed").getBoundingClientRect().right === document.querySelector(".user-dashboard").getBoundingClientRect().right'), true);
  await screen('user-dashboard-1440');
  await widthCheck('/my-submissions', 390);
  await evaluate('document.querySelector(".user-report").click()');
  await waitFor('!document.querySelector(".user-feed")');
  await screen('user-dashboard-detail-390');
  await clickText('Back to reports');
  await waitFor('!!document.querySelector(".user-feed")');
  await screen('user-dashboard-list-390');
  pass('user dashboard sidebar/full-width content, report selection, detail focus, and back-to-list');
  await navigate('/admin', 'document.body.innerText.includes("Administrator access required")'); pass('member blocked from admin UI');
  await setEmulatorAdmin(email, true, 'demo-presyonatin-tests');
  await navigate('/profile', '!!document.querySelector("#displayName")'); await clickText('Sign out'); await waitFor('location.pathname === "/sign-in" && !!document.querySelector("#email")');
  await fill('#email', email); await fill('#password', password); await clickText('Sign in'); await waitFor('location.pathname === "/profile" && document.querySelector(".user-nav")?.innerText.includes("Admin")');
  await navigate('/admin/reports', 'document.body.innerText.includes("Another administrator must review")'); pass('admin claim refresh and own-report review blocked');
  for (const width of [360, 390, 768, 1024, 1440]) {
    for (const route of ['/', '/products', '/markets', '/basket', '/submit', '/profile', '/my-submissions', '/admin', '/admin/reports', '/admin/products', '/admin/markets']) await widthCheck(route, width);
    pass(`no horizontal overflow across 10 routes at ${width}px`);
  }
  await widthCheck('/admin', 1440); await screen('admin-overview-1440');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".admin-menu-toggle")).display'), 'none');
  assert.equal(await evaluate('document.querySelector(".admin-sidebar").getBoundingClientRect().right <= document.querySelector(".admin-content").getBoundingClientRect().left'), true);
  await evaluate('document.querySelector(".admin-nav a[href$=products]").click()');
  await waitFor('location.pathname === "/admin/products"');
  assert.equal(await evaluate('document.querySelector(".admin-nav [aria-current=page]").textContent'), 'Products');
  await waitFor('document.querySelectorAll(".admin-product-card").length > 0');
  const productCount = await evaluate('document.querySelectorAll(".admin-product-card").length');
  assert.equal(await evaluate('document.querySelector(".admin-product-filters button[aria-pressed=true]").textContent'), 'All');
  const category = await evaluate('document.querySelectorAll(".admin-product-filters button")[1].textContent');
  const expectedCount = await evaluate(`Array.from(document.querySelectorAll('.admin-product-card .catalog-card__type')).filter(el => el.textContent === ${JSON.stringify(category)}).length`);
  await evaluate('document.querySelectorAll(".admin-product-filters button")[1].focus()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await waitFor(`document.querySelectorAll('.admin-product-card').length === ${expectedCount}`);
  assert.equal(await evaluate('document.activeElement.getAttribute("aria-pressed")'), 'true');
  assert.equal(await evaluate(`Array.from(document.querySelectorAll('.admin-product-card .catalog-card__type')).every(el => el.textContent === ${JSON.stringify(category)})`), true);
  await evaluate('document.querySelector(".admin-product-card button").click()');
  await waitFor('!!document.querySelector(".admin-editor")');
  assert.equal(await evaluate('document.querySelector("#catalog-name").readOnly'), true);
  await clickText('Cancel');
  await evaluate('document.querySelector(".admin-product-filters button").click()');
  await waitFor(`document.querySelectorAll('.admin-product-card').length === ${productCount}`);
  assert.equal(await evaluate('Array.from(document.querySelectorAll(".admin-product-card")).every(card => card.querySelector(".admin-product-status") && card.querySelector(".admin-product-id"))'), true);
  await screen('admin-products-grid-1440');
  await widthCheck('/admin/products', 390); await screen('admin-products-grid-390');
  await widthCheck('/admin/products', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 1'), false);
  await evaluate('document.documentElement.style.fontSize = ""');
  pass('product cards, default All, keyboard category filtering, edit/cancel, reset to All, and narrow doubled-text reflow');
  await widthCheck('/admin', 390);
  await clickText('Open navigation');
  await screen('admin-menu-390');
  await evaluate('document.querySelector(".admin-nav a").focus(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true}))');
  await waitFor('document.querySelector(".admin-menu-toggle").getAttribute("aria-expanded") === "false"');
  assert.equal(await evaluate('document.activeElement.classList.contains("admin-menu-toggle")'), true);
  await clickText('Open navigation');
  await evaluate('document.querySelector(".admin-nav a[href$=markets]").click()');
  await waitFor('location.pathname === "/admin/markets" && document.querySelector(".admin-menu-toggle").getAttribute("aria-expanded") === "false"');
  await widthCheck('/admin', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  await clickText('Open navigation');
  await screen('admin-menu-320-zoom');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 1'), false, await evaluate('JSON.stringify([...document.querySelectorAll("body *")].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0,8).map(el => ({tag:el.tagName, cls:el.className})))'));
  await evaluate('document.documentElement.style.fontSize = ""');
  pass('admin sidebar layout, active links, phone navigation, Escape focus, and 320px doubled text');
  await navigate('/admin/profile', '!!document.querySelector("#displayName")');
  await checkProfile('admin', 'Updated reviewer');
  assert.equal(await evaluate('!!document.querySelector(".admin-sidebar") && !document.querySelector(".site-header")'), true);
  assert.equal(await evaluate('document.querySelector(".admin-nav [aria-current=page]").textContent'), 'Profile');
  assert.equal(await evaluate('document.querySelector(".admin-topbar").innerText.includes("My profile")'), false);
  await fill('#displayName', 'Admin workspace reviewer'); await clickText('Save profile');
  await waitFor('document.body.innerText.includes("Profile saved.")');
  assert.equal(await evaluate('document.querySelector(".profile-form button").disabled'), true);
  assert.equal(await evaluate('location.pathname'), '/admin/profile');
  assert.equal(await evaluate('[...document.querySelectorAll(".admin-page a")].some(el => getComputedStyle(el).textDecorationLine.includes("underline"))'), false);
  for (const width of [360, 390, 768, 1024, 1440]) {
    await widthCheck('/admin/profile', width);
    if ([390, 1440].includes(width)) await screen(`admin-profile-${width}`);
  }
  await widthCheck('/admin/profile', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 1'), false);
  await evaluate('document.documentElement.style.fontSize = ""');
  pass('integrated admin profile saves in workspace, responsive layout, no underlined admin links');
  await evaluate('document.querySelector(".profile-security a").click()');
  await waitFor('location.pathname === "/reset-password" && !!document.querySelector("#email")');
  await checkResetNavigation('/admin/profile');
  await clickText('Send reset link');
  await waitFor(`document.body.innerText.includes(${JSON.stringify(resetConfirmation)})`);
  for (const width of [360, 390, 768, 1024, 1440]) {
    await widthCheck('/reset-password', width);
    if ([390, 1440].includes(width)) await screen(`reset-admin-${width}`);
  }
  await evaluate('document.querySelector(".reset-navigation a").click()');
  await waitFor('location.pathname === "/admin/profile" && !!document.querySelector("#displayName")');
  pass('admin reset: same form, email prefill, role-correct return, confirmation and responsive layout');
  await widthCheck('/admin/products', 390); await clickText('Add product'); await screen('admin-product-390');
  assert.equal(await evaluate('document.activeElement.tagName'), 'H2'); pass('catalog editor focus');
  await widthCheck('/', 390); await screen('home-390');
  await widthCheck('/basket', 1440); await screen('basket-1440');
  await widthCheck('/submit', 390); await screen('submit-390');
  await widthCheck('/profile', 320);
  await evaluate('document.documentElement.style.fontSize = "200%"');
  if (await evaluate('document.documentElement.scrollWidth > innerWidth + 1')) {
    const elements = await evaluate('[...document.querySelectorAll("body *")].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>({tag:el.tagName,cls:el.className,width:el.getBoundingClientRect().width,text:el.textContent.slice(0,60)}))');
    throw new Error(`Profile overflow at 320px and 200% text size: ${JSON.stringify(elements)}`);
  }
  pass('profile narrow reflow at 320px and 200% root text size');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await widthCheck('/', 390);
  assert.notEqual(await evaluate('document.querySelector(".word-reveal").dataset.reveal'), 'waiting'); pass('reduced-motion heading remains visible');
  await evaluate('document.activeElement?.blur()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  const focused = await evaluate('({ tag: document.activeElement.tagName, outline: getComputedStyle(document.activeElement).outlineStyle })');
  assert.notEqual(focused.tag, 'BODY'); assert.notEqual(focused.outline, 'none'); pass('keyboard Tab reaches a visibly focused control');
  assert.deepEqual(browserErrors, []); pass('no uncaught browser exceptions');
  await writeFile('.qa/browser-results.json', JSON.stringify({ passed: results, exceptions: browserErrors }, null, 2));
} finally {
  if (socket?.readyState === WebSocket.OPEN) { socket.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); socket.close(); }
  if (browser && browser.exitCode === null) browser.kill();
  await server.close(); await environment.cleanup();
}
