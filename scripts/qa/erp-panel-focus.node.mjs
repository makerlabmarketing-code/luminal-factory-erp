import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

test('ERP panel keeps keyboard focus inside while the requested field loads', async (t) => {
  const playwright = path.resolve(process.env.QA_PLAYWRIGHT_MODULE || 'node_modules/playwright/index.mjs');
  const { chromium } = await import(pathToFileURL(playwright).href);
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.QA_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());
  const source = await readFile(new URL('../../lib/modal-focus.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await t.test(`${viewport.width}×${viewport.height}`, async () => {
      const page = await browser.newPage({ viewport });
      try {
        await page.route('**/*', route => route.abort());
        await page.setContent(`
          <button id="open">Thêm thành viên</button>
          <section role="dialog" aria-label="Thêm thành viên" tabindex="-1" hidden>
            <button id="close">Đóng</button>
            <label for="employee">Nhân sự</label>
            <select id="employee" disabled><option>Nhân sự mẫu</option></select>
            <button id="save">Thêm</button>
          </section>`);
        await page.addScriptTag({ content: `(() => {
          const exports = {};
          ${compiled}
          const panel = document.querySelector('[role="dialog"]');
          document.querySelector('#open').addEventListener('click', () => {
            panel.hidden = false;
            const dispose = exports.containModalFocus(panel, {
              initialFocus: '#employee',
              onEscape: () => { panel.hidden = true; dispose(); },
            });
          });
        })();` });

        const focusId = () => page.evaluate(() => document.activeElement?.id);
        await page.locator('#open').focus();
        await page.keyboard.press('Enter');
        assert.equal(await focusId(), 'close', 'Focus must enter the panel immediately');
        await page.locator('#employee').evaluate(field => { field.disabled = false; });
        assert.equal(await focusId(), 'close', 'Loading must not steal focus');
        const moves = [['Tab', 'employee'], ['Tab', 'save'], ['Tab', 'close'], ['Shift+Tab', 'save']];
        for (const [key, expected] of moves) {
          await page.keyboard.press(key);
          assert.equal(await focusId(), expected, key);
        }
        await page.keyboard.press('Escape');
        assert.equal(await page.getByRole('dialog').count(), 0);
        assert.equal(await focusId(), 'open');
      } finally {
        await page.close();
      }
    });
  }
});
