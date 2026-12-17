import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const origin = new URL(process.env.QA_BASE_URL || 'https://erp.luminalfactory.com');
if (origin.protocol !== 'https:' || origin.hostname !== 'erp.luminalfactory.com' || origin.username || origin.password) {
  throw new Error('QA_BASE_URL must be https://erp.luminalfactory.com');
}
const storageState = process.env.QA_STORAGE_STATE_PATH;
if (storageState && process.env.GITHUB_ACTIONS === 'true') {
  throw new Error('Authenticated QA is forbidden on public GitHub Actions runners. Use a private local session.');
}
const createPanels = new Map([
  ['/admin/capital', { opener: 'Thêm Giao Dịch', title: 'Ghi sổ thu chi', action: 'Ghi sổ' }],
  ['/admin/employees', { opener: 'Tạo nhân sự', title: 'Tạo hồ sơ nhân sự', action: 'Lưu' }],
]);
const routes = ['/login', '/admin/capital', '/admin/projects', '/admin/employees', '/admin/payroll', '/staff/tasks'];
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'tablet-portrait', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];
const outputDir = path.resolve(process.env.QA_OUTPUT_DIR || '.qa-browser-results');
const observations = [];
const problems = [];
const startedAt = new Date().toISOString();
const clip = value => String(value || '').replace(/https?:\/\/\S+/g, '[url]').slice(0, 220);

async function audit(page, route, viewport, inspectAccessibility) {
  const label = viewport.name + ' ' + route;
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(clip(error.message)));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(clip(message.text()));
  });
  let response;
  try {
    response = await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(350);
    const finalUrl = new URL(page.url());
    if (finalUrl.origin !== origin.origin) throw new Error('Unexpected redirect outside ERP origin');
    if (!response || response.status() >= 500) throw new Error('HTTP document status ' + (response?.status() ?? 'unknown'));
    let body = await page.locator('body').innerText({ timeout: 7000 });
    if (body.trim().length < 12) {
      await page.waitForTimeout(650);
      body = await page.locator('body').innerText({ timeout: 7000 });
    }
    if (body.trim().length < 12) throw new Error('Page body is blank');
    if (/Application error: a client-side exception|Internal Server Error/i.test(body.slice(0, 800))) {
      throw new Error('Visible application exception');
    }
    // A generic 200/visible body is not a security check. All guest ERP routes
    // must show the actual login form or explicitly deny unauthorized access.
    const denied = response.status() === 401 || response.status() === 403;
    const authWall = /\/(login|auth)(\/|$)/.test(finalUrl.pathname) ||
      await page.locator('input[type="password"]').count() > 0;
    if (response.status() === 404) throw new Error('Unexpected 404 for ERP route');
    const createPanel = storageState ? createPanels.get(route) : undefined;
    if (createPanel && (denied || authWall)) {
      throw new Error('Authenticated panel check requires a valid session with access to this page');
    }
    if (!storageState && (route === '/login' || !denied)) {
      const loginHeading = await page.getByRole('heading', { name: /Đăng nhập ERP/i }).count() > 0;
      const emailField = await page.locator('input[type="email"]').count() > 0;
      const passwordField = await page.locator('input[type="password"]').count() > 0;
      const loginButton = await page.getByRole('button', { name: 'Đăng nhập', exact: true }).count() > 0;
      if (!loginHeading || !emailField || !passwordField || !loginButton) {
        throw new Error(route === '/login'
          ? 'ERP login form is incomplete'
          : 'Guest route rendered without a complete login gate');
      }
    }
    const overflowPx = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    if (!storageState && !denied && overflowPx > 4) {
      throw new Error('Login form causes horizontal viewport overflow: ' + overflowPx + 'px');
    }
    const observation = {
      viewport: viewport.name, route, status: response.status(), finalPath: finalUrl.pathname,
      mode: denied ? 'access-denied' : authWall ? 'login-gated' : 'rendered',
      overflowPx, consoleErrors: consoleErrors.slice(0, 3),
    };
    observations.push(observation);
    if (route === '/login' && !storageState && !denied && inspectAccessibility) {
      observation.loginAccessibility = await inspectAccessibility(page);
    }
    if (createPanel) {
      const accessibility = await auditCreatePanel(page, createPanel, inspectAccessibility);
      if (route === '/admin/capital') {
        observation.ledgerPanelAccessibility = accessibility;
        await auditLedger(page, label);
      }
      observation.createPanelChecked = true;
    }
    if (pageErrors.length) throw new Error('JavaScript exception: ' + pageErrors.join(' | '));
  } catch (error) {
    problems.push({ viewport: viewport.name, route, message: clip(error.message), step: 'Open and inspect ' + route });
    if (!storageState && process.env.QA_CAPTURE_GUEST_SCREENSHOTS === '1') {
      await page.screenshot({ path: path.join(outputDir, 'guest-' + viewport.name + '-' + route.replaceAll('/', '_') + '.png'), fullPage: true }).catch(() => {});
    }
  }
}

async function auditCreatePanel(page, { opener, title, action }, inspectAccessibility) {
  const button = page.getByRole('button', { name: opener, exact: true });
  await button.click({ timeout: 5000 });
  const panel = page.getByRole('dialog', { name: title, exact: true });
  await panel.waitFor({ state: 'visible', timeout: 5000 });
  await panel.locator('footer').getByRole('button', { name: action, exact: true })
    .waitFor({ state: 'visible', timeout: 5000 });
  const isRightPanel = await panel.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished.catch(() => {})));
    const { top, right, bottom, left } = element.getBoundingClientRect();
    return Math.abs(top) <= 2 && Math.abs(right - window.innerWidth) <= 2 &&
      Math.abs(bottom - window.innerHeight) <= 2 && (window.innerWidth < 1024 || left > 2);
  }, undefined, { timeout: 5000 });
  if (!isRightPanel) throw new Error('Create form did not open as a full-height right-side panel');

  await panel.getByRole('button', { name: 'Đóng panel', exact: true }).focus({ timeout: 5000 });
  await page.keyboard.press('Shift+Tab');
  if (!await panel.evaluate(element => element.contains(document.activeElement))) {
    throw new Error('Keyboard focus escaped the open panel');
  }
  const accessibility = inspectAccessibility
    ? await inspectAccessibility(page, '[role="dialog"][aria-modal="true"]')
    : undefined;
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden', timeout: 5000 });
  if (!await button.evaluate(element => element === document.activeElement)) {
    throw new Error('Closing the panel did not restore focus to the opener');
  }
  return accessibility;
}

async function auditLedger(page, label) {
  const boxes = page.locator('tbody input[type="checkbox"]');
  const count = await boxes.count();
  if (!count) return;
  await boxes.first().check();
  const toolbar = page.getByRole('region', { name: 'Công cụ giao dịch đã chọn' });
  await toolbar.getByText('1 giao dịch đã chọn').waitFor({ state: 'visible', timeout: 5000 });
  if (count > 1) {
    await boxes.nth(1).check();
    await toolbar.getByText('2 giao dịch đã chọn').waitFor({ state: 'visible', timeout: 5000 });
    if (await toolbar.getByRole('button', { name: /Xác nhận đã thu|Xác nhận đã trả|Thử gửi email|Duyệt/i }).count()) {
      throw new Error('Unsafe finance action shown for multiple selected rows at ' + label);
    }
  }
  await toolbar.getByRole('button', { name: 'Bỏ chọn' }).click();
  if (await page.locator('tbody input[type="checkbox"]:checked').count()) throw new Error('Selection not cleared');
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  const playwrightPath = path.resolve(process.env.QA_PLAYWRIGHT_MODULE ||
    fileURLToPath(new URL('../../tools/design-qa/node_modules/playwright/index.mjs', import.meta.url)));
  let browser;
  try {
    const { chromium } = await import(pathToFileURL(playwrightPath).href);
    const inspectAccessibility = process.env.QA_ACCESSIBILITY === '1'
      ? (await import('../../tools/design-qa/accessibility.mjs')).inspectAccessibility
      : undefined;
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.QA_CHROMIUM_EXECUTABLE || undefined,
    });
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        ...(storageState ? { storageState: path.resolve(storageState) } : {}),
        acceptDownloads: false,
      });
      await context.route('**/*', route => {
        const method = route.request().method();
        const uri = route.request().url();
        if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !uri.includes('/auth/v1/token')) {
          return route.abort('blockedbyclient');
        }
        return route.continue();
      });
      for (const route of routes) {
        const page = await context.newPage();
        await audit(page, route, viewport, inspectAccessibility);
        await page.close();
      }
      await context.close();
    }
  } catch (error) {
    problems.push({ step: 'Browser bootstrap', message: clip(error.message) });
  } finally {
    await browser?.close();
  }
  const report = { startedAt, baseOrigin: origin.origin, mode: storageState ? 'local-authenticated-readonly' : 'public-guest-readonly', checks: observations.length, problems, observations };
  await writeFile(path.join(outputDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  const summary = [
    '## Luminal ERP browser QA',
    '',
    '- Mode: ' + report.mode,
    '- Pages inspected: ' + observations.length,
    '- Failures: ' + problems.length,
    ...(storageState ? ['- Create panels verified: ' + observations.filter(item => item.createPanelChecked).length] : []),
    '- IMPORTANT: guest smoke does not certify authenticated tab/menu/table/panel workflows.',
    '',
    ...problems.map(problem => '- FAIL ' + (problem.viewport || '') + ' ' + (problem.route || problem.step) + ': ' + problem.message),
    '',
  ].join('\n');
  const accessibilitySummary = observations
    .filter(observation => observation.loginAccessibility)
    .map(({ viewport, loginAccessibility: { violations, needsReview } }) =>
      `- axe /login ${viewport}: ${violations.map(({ id, count }) => `${id} (${count})`).join(', ') || 'no violations'}; ${needsReview.length} rules need manual review.`)
    .join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + accessibilitySummary + '\n');
  }
  process.stdout.write(summary);
  if (problems.length) process.exitCode = 1;
}

await main();
