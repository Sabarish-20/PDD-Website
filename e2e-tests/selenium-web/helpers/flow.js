import { By, until } from 'selenium-webdriver';
import http from 'http';

export const BASE_URL = 'http://localhost:5173';

/**
 * Resets the mock backend's in-memory database via its test-only endpoint.
 * Every test FILE calls this once in its top-level before() hook so each file
 * gets a deterministic, isolated starting state — this matters because the
 * mock login endpoint always resolves to the same fixed user id
 * ("mock-user-uuid-12345") regardless of username, so without a reset, only
 * the first file to run would ever see the CreateProfile screen; every file
 * after it would find a profile already exists and land on SelectProfile
 * instead.
 */
export function resetBackend() {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: 'localhost', port: 54321, method: 'POST', path: '/_test/reset' }, (res) => {
      res.on('data', () => {});
      res.on('end', () => resolve());
    });
    req.on('error', reject);
    req.end();
  });
}

/**
 * Drives the real app from a fresh load through Splash -> Auth -> Login ->
 * CreateProfile -> Dashboard, using a given username. Assumes resetBackend()
 * was already called so no profile exists yet for the mock user.
 */
export async function loginAndCreateProfile(driver, { username, fullName = 'Eleanor Vance', password = 'password123' }) {
  await driver.get(BASE_URL);
  await driver.wait(until.elementLocated(By.xpath("//h2[text()='GriefBridge']")), 8000);

  await driver.findElement(By.id('authUsername')).sendKeys(username);
  await driver.findElement(By.id('authPassword')).sendKeys(password);
  await driver.findElement(By.xpath("//button[@type='submit']")).click();

  await driver.wait(until.elementLocated(By.xpath("//h2[text()='Create Memory Profile']")), 8000);
  await driver.findElement(By.id('profileFullName')).sendKeys(fullName);
  await driver.findElement(By.id('profileContinueButton')).click();

  await driver.wait(until.elementLocated(By.xpath("//span[text()='GriefBridge']")), 8000);
}

/**
 * Reliably clears a React-controlled <input>/<textarea>.
 *
 * WebDriver's native element.clear() empties the DOM `value` attribute but does
 * not always fire the native 'input' event through the path React's synthetic
 * event system listens on in this Chrome/React combination — so the DOM shows
 * an empty value (getAttribute('value') === '') while React's own state (and
 * anything derived from it, like a disabled prop) can still reflect the old
 * value. This uses the native HTMLInputElement value setter directly and
 * dispatches a real 'input' event, which is the standard reliable workaround.
 */
export async function clearReactInput(driver, element) {
  await driver.executeScript(`
    const el = arguments[0];
    const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    nativeSetter.call(el, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  `, element);
}

/** Navigates to a top-nav tab by its visible label (Home/Chat/Call/Journal/Vault/Family/Settings). */
export async function goToTab(driver, label) {
  const tabButtons = await driver.findElements(By.css('.tab-nav-button'));
  for (const btn of tabButtons) {
    const text = await btn.getText();
    if (text.trim() === label) {
      await btn.click();
      return;
    }
  }
  throw new Error(`Tab labeled "${label}" not found in .tab-nav-button elements`);
}
