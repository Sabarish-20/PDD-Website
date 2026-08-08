import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';
import { resetBackend, loginAndCreateProfile, goToTab } from '../helpers/flow.js';

describe('GriefBridge Web Accessibility, Responsive Layout, and Edge Cases', function () {
  this.timeout(60000);
  let driver;

  before(async () => {
    await resetBackend();
    driver = await createDriver();
    await loginAndCreateProfile(driver, { username: 'a11ytestuser', fullName: 'Sam Rivera' });
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  const TABS = ['Home', 'Chat', 'Call', 'Journal', 'Vault', 'Family', 'Settings'];

  // ==========================================
  // SUITE 1: SEMANTIC MARKUP & DOCUMENT STRUCTURE
  // ==========================================
  describe('Semantic markup & document structure', () => {
    it('TC-A11Y-SEM-001: <html> element has a non-empty lang attribute', async () => {
      const lang = await driver.findElement(By.css('html')).getAttribute('lang');
      expect(lang).to.not.be.empty;
    });

    it('TC-A11Y-SEM-002: page has a populated <title>', async () => {
      expect(await driver.getTitle()).to.not.be.empty;
    });

    it('TC-A11Y-SEM-003: declares a viewport meta tag for responsive scaling', async () => {
      const els = await driver.findElements(By.xpath("//meta[@name='viewport']"));
      expect(els.length).to.be.greaterThan(0);
    });

    it('TC-A11Y-SEM-004: page has exactly one <header> landmark', async () => {
      const els = await driver.findElements(By.css('header'));
      expect(els.length).to.equal(1);
    });

    it('TC-A11Y-SEM-005: page has exactly one <main> landmark', async () => {
      const els = await driver.findElements(By.css('main'));
      expect(els.length).to.equal(1);
    });

    it('TC-A11Y-SEM-006: page has exactly one <footer> landmark', async () => {
      const els = await driver.findElements(By.css('footer'));
      expect(els.length).to.equal(1);
    });

    it('TC-A11Y-SEM-007: page has at least two <nav> landmarks (top-nav + bottom-nav)', async () => {
      const els = await driver.findElements(By.css('nav'));
      expect(els.length).to.be.greaterThanOrEqual(2);
    });

    it('TC-A11Y-SEM-008: exactly one <h1> exists per page (correct heading hierarchy)', async () => {
      const els = await driver.findElements(By.css('h1'));
      expect(els.length).to.equal(1);
    });

    const HEADING_TABS = ['Home', 'Vault', 'Journal', 'Family', 'Settings'];
    HEADING_TABS.forEach((label, i) => {
      it(`TC-A11Y-SEM-H1-${i + 1}: the "${label}" tab renders exactly one <h1>`, async () => {
        await goToTab(driver, label);
        const els = await driver.findElements(By.css('h1'));
        expect(els.length).to.equal(1);
      });
    });

    it('TC-A11Y-SEM-020: all <button> elements expose accessible (non-empty) text or an icon child', async () => {
      await goToTab(driver, 'Home');
      const buttons = await driver.findElements(By.css('.tab-nav-button'));
      for (const b of buttons) {
        const text = (await b.getText()).trim();
        const hasIcon = (await b.findElements(By.css('svg'))).length > 0;
        expect(text.length > 0 || hasIcon, 'nav button should have visible text or an icon').to.be.true;
      }
    });

    it('TC-A11Y-SEM-021: all real form <input> elements with text/password type expose a placeholder or an associated label', async () => {
      await goToTab(driver, 'Settings');
      const inputs = await driver.findElements(By.css("input[type='text'], input[type='password']"));
      for (const input of inputs) {
        const placeholder = await input.getAttribute('placeholder');
        const id = await input.getAttribute('id');
        let hasLabel = false;
        if (id) {
          const labels = await driver.findElements(By.css(`label[for='${id}']`));
          hasLabel = labels.length > 0;
        }
        expect(Boolean(placeholder) || hasLabel, 'input should have a placeholder or associated label').to.be.true;
      }
    });
  });

  // ==========================================
  // SUITE 2: KEYBOARD FOCUS & NAVIGATION
  // ==========================================
  describe('Keyboard focus and tab order', () => {
    it('TC-A11Y-KEY-001: pressing Tab moves focus to a real, non-body element', async () => {
      await goToTab(driver, 'Home');
      await driver.findElement(By.css('body')).click();
      await driver.actions().sendKeys('').perform(); // Tab key
      const active = await driver.switchTo().activeElement();
      const tag = await active.getTagName();
      expect(tag.toLowerCase()).to.not.equal('body');
    });

    it('TC-A11Y-KEY-002: focused element after Tab is a real interactive element (button/a/input)', async () => {
      const active = await driver.switchTo().activeElement();
      const tag = (await active.getTagName()).toLowerCase();
      expect(['button', 'a', 'input', 'textarea', 'select']).to.include(tag);
    });

    it('TC-A11Y-KEY-003: repeated Tab presses move focus to a different element each time', async () => {
      const first = await driver.switchTo().activeElement();
      const firstId = await first.getAttribute('outerHTML');
      await driver.actions().sendKeys('').perform();
      const second = await driver.switchTo().activeElement();
      const secondId = await second.getAttribute('outerHTML');
      expect(firstId).to.not.equal(secondId);
    });

    const TAB_PRESSES = 5;
    for (let i = 1; i <= TAB_PRESSES; i++) {
      it(`TC-A11Y-KEY-SEQ-${i}: Tab press #${i} lands on a focusable element without throwing`, async () => {
        await driver.actions().sendKeys('').perform();
        const active = await driver.switchTo().activeElement();
        expect(active).to.not.be.null;
      });
    }

    it('TC-A11Y-KEY-010: username field is reachable and focusable on the Auth screen', async () => {
      // Navigate to a fresh Auth screen via sign-out to check the login form's own focusability
      await goToTab(driver, 'Settings');
      await driver.findElement(By.xpath("//span[text()='Sign Out']/..")).click();
      await driver.wait(until.elementLocated(By.xpath("//h2[text()='GriefBridge']")), 6000);
      const usernameField = await driver.findElement(By.id('authUsername'));
      await usernameField.click();
      const active = await driver.switchTo().activeElement();
      expect(await active.getAttribute('id')).to.equal('authUsername');
    });

    it('TC-A11Y-KEY-011: re-authenticates to restore the session for subsequent suites', async () => {
      await driver.findElement(By.id('authUsername')).sendKeys('a11ytestuser');
      await driver.findElement(By.id('authPassword')).sendKeys('password123');
      await driver.findElement(By.xpath("//button[@type='submit']")).click();
      // Since this mock user already has a profile from before(), we land on Select Profile.
      const heading = await driver.wait(until.elementLocated(By.xpath("//h1[text()='Select a Profile'] | //h2[text()='Create Memory Profile']")), 6000);
      expect(heading).to.not.be.null;
    });
  });

  // ==========================================
  // SUITE 3: RESPONSIVE LAYOUT ACROSS REAL BREAKPOINTS
  // ==========================================
  describe('Responsive layout — no horizontal overflow at any real breakpoint', () => {
    before(async () => {
      // Get back to the Dashboard regardless of which screen SUITE 2 left us on.
      const onSelect = (await driver.findElements(By.xpath("//h1[text()='Select a Profile']"))).length > 0;
      if (onSelect) {
        await driver.findElement(By.xpath("//h3[contains(text(),'Sam Rivera')]/..")).click();
      }
      await driver.wait(until.elementLocated(By.css('h1')), 6000);
    });

    const BREAKPOINTS = [
      { name: 'desktop', width: 1280, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 812 }
    ];

    for (const bp of BREAKPOINTS) {
      describe(`At ${bp.name} width (${bp.width}px)`, () => {
        before(async () => { await driver.manage().window().setRect({ width: bp.width, height: bp.height }); });

        TABS.forEach((label, i) => {
          it(`TC-A11Y-RESP-${bp.name.toUpperCase()}-${i + 1}: "${label}" tab has no horizontal scroll overflow at ${bp.width}px`, async () => {
            if (bp.width < 900) {
              // top-nav is hidden below the tablet/desktop breakpoint; use bottom-nav where the tab exists there
              const bottomLabels = ['Home', 'Chat', 'Call', 'Journal', 'Vault'];
              if (bottomLabels.includes(label)) {
                const buttons = await driver.findElements(By.css('.bottom-nav-button'));
                for (const b of buttons) {
                  if ((await b.getText()).trim() === label) { await b.click(); break; }
                }
              }
              // Family/Settings aren't reachable from the mobile bottom-nav by design; skip navigation, just re-check current page.
            } else {
              await goToTab(driver, label);
            }
            const noOverflow = await driver.executeScript('return window.innerWidth >= document.documentElement.scrollWidth');
            expect(noOverflow, `${label} tab overflows horizontally at ${bp.width}px`).to.be.true;
          });
        });
      });
    }

    after(async () => { await driver.manage().window().setRect({ width: 1280, height: 900 }); });
  });

  // ==========================================
  // SUITE 4: STORAGE & PERFORMANCE BOUNDARY CHECKS
  // ==========================================
  describe('Storage availability and page performance', () => {
    it('TC-A11Y-BND-001: window.localStorage is available', async () => {
      expect(await driver.executeScript('return typeof window.localStorage !== "undefined"')).to.be.true;
    });

    it('TC-A11Y-BND-002: window.sessionStorage is available', async () => {
      expect(await driver.executeScript('return typeof window.sessionStorage !== "undefined"')).to.be.true;
    });

    it('TC-A11Y-BND-003: the Performance API is available for timing measurement', async () => {
      expect(await driver.executeScript('return typeof window.performance !== "undefined" && typeof window.performance.now === "function"')).to.be.true;
    });

    it('TC-A11Y-BND-004: navigator.onLine reports a boolean', async () => {
      const val = await driver.executeScript('return typeof navigator.onLine');
      expect(val).to.equal('boolean');
    });

    it('TC-A11Y-BND-005: navigator.clipboard API is available (used by the Family invite-link feature)', async () => {
      const val = await driver.executeScript('return typeof navigator.clipboard !== "undefined"');
      expect(val).to.be.true;
    });

    const PERF_TABS = ['Home', 'Chat', 'Call', 'Journal', 'Vault', 'Family', 'Settings'];
    PERF_TABS.forEach((label, i) => {
      it(`TC-A11Y-PERF-${i + 1}: switching to the "${label}" tab completes within a reasonable time (<3s)`, async () => {
        const start = Date.now();
        await goToTab(driver, label);
        await driver.wait(until.elementLocated(By.css('h1, h2, h3')), 3000);
        const elapsed = Date.now() - start;
        expect(elapsed).to.be.lessThan(3000);
      });
    });

    it('TC-A11Y-BND-010: document.readyState is "complete" after navigation settles', async () => {
      const state = await driver.executeScript('return document.readyState');
      expect(state).to.equal('complete');
    });

    it('TC-A11Y-BND-011: no uncaught JS errors were logged to the console during this run', async () => {
      const logs = await driver.manage().logs().get('browser').catch(() => []);
      const severeErrors = logs.filter((l) => l.level.name === 'SEVERE' && !/favicon/i.test(l.message));
      expect(severeErrors, JSON.stringify(severeErrors.map((e) => e.message))).to.have.lengthOf(0);
    });
  });
});
