import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function runWithoutNoise(page: Page): Promise<void> {
  await page.locator('#sl-noise').fill('0');
  await page.locator('#btn-run-clean').press('Enter');
  await expect(page.locator('#btn-run-clean')).toBeEnabled({ timeout: 20_000 });
  await expect(page.locator('#result-banner')).toContainText('TEST PASSED');
  await expect(page.locator('#btn-encrypt')).toBeEnabled();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});

test('each setting retires the previous run and requires a new exchange', async ({ page }) => {
  for (const [selector, value] of [
    ['#sl-threshold', '5'],
    ['#sl-photons', '128'],
    ['#sl-noise', '2'],
  ]) {
    await runWithoutNoise(page);
    await expect(page.locator('#btn-postprocess')).toBeEnabled();
    const setting = page.locator(selector);
    await setting.fill(value);
    await expect(setting).toBeFocused();
    await expect(page.locator('#result-banner')).toBeHidden();
    await expect(page.locator('#btn-encrypt')).toBeDisabled();
    await expect(page.locator('#btn-postprocess')).toBeDisabled();
    await expect(page.locator('#channel-caption')).toContainText('Settings changed. Run a fresh exchange');
    await expect(page.locator('#cnt-error-pct')).toHaveText('unobserved');
  }
  const scan = await new AxeBuilder({ page }).include('#exhibit-channel').include('#channel-caption')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('an unfinished encryption cannot restore evidence after a settings edit', async ({ page }) => {
  await runWithoutNoise(page);
  await page.evaluate(() => {
    const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    crypto.subtle.encrypt = async (...args: Parameters<SubtleCrypto['encrypt']>) => {
      document.body.dataset.encryptionPaused = 'true';
      await new Promise<void>(resolve => window.addEventListener('continue-classroom-encryption', () => resolve(), { once: true }));
      return encrypt(...args);
    };
    const decrypt = crypto.subtle.decrypt.bind(crypto.subtle);
    crypto.subtle.decrypt = async (...args: Parameters<SubtleCrypto['decrypt']>) => {
      const plaintext = await decrypt(...args);
      document.body.dataset.decryptionFinished = 'true';
      return plaintext;
    };
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('#btn-encrypt').press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-encryption-paused', 'true');
  await page.locator('#sl-threshold').fill('5');
  await page.evaluate(() => window.dispatchEvent(new Event('continue-classroom-encryption')));
  await expect(page.locator('body')).toHaveAttribute('data-decryption-finished', 'true');
  await expect(page.locator('#step-6-body')).toBeEmpty();
  await expect(page.locator('#btn-encrypt')).toBeDisabled();
  expect(errors).toEqual([]);
});
