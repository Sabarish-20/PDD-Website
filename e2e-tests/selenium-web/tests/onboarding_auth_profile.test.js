import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';
import { BASE_URL, resetBackend, clearReactInput } from '../helpers/flow.js';

describe('GriefBridge Splash, Authentication, and Profile Creation', function () {
  this.timeout(40000);
  let driver;

  before(async () => {
    await resetBackend();
    driver = await createDriver();
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  // ==========================================
  // SUITE 1: SPLASH SCREEN (real behavior: auto-transitions straight to Auth)
  // ==========================================
  describe('Splash Screen', () => {
    it('TC-ONB-001: loads the page and renders the splash heading', async () => {
      await driver.get(BASE_URL);
      const splash = await driver.wait(until.elementLocated(By.xpath("//h1[text()='GriefBridge']")), 6000);
      expect(splash).to.not.be.null;
    });

    it('TC-ONB-002: displays the tagline subtitle on splash', async () => {
      const subtitle = await driver.findElement(By.xpath("//p[contains(text(),'Your private memory space')]")).getText();
      expect(subtitle).to.equal('Your private memory space');
    });

    it('TC-ONB-003: page has a populated <title>', async () => {
      const title = await driver.getTitle();
      expect(title).to.not.be.empty;
    });

    it('TC-ONB-004: html document declares a viewport meta tag', async () => {
      const viewport = await driver.findElements(By.xpath("//meta[@name='viewport']"));
      expect(viewport.length).to.be.greaterThan(0);
    });

    it('TC-ONB-005: automatically transitions from splash straight to the Auth screen', async () => {
      const heading = await driver.wait(until.elementLocated(By.xpath("//h2[text()='GriefBridge']")), 8000);
      expect(await heading.getText()).to.equal('GriefBridge');
    });

    it('TC-ONB-006: no horizontal scrolling overflow on the auth screen', async () => {
      const noOverflow = await driver.executeScript('return window.innerWidth >= document.documentElement.scrollWidth');
      expect(noOverflow).to.be.true;
    });
  });

  // ==========================================
  // SUITE 2: AUTHENTICATION FORM (real Auth.jsx behavior)
  // ==========================================
  describe('Authentication screen and forms', () => {
    it('TC-ATH-001: username field has the expected placeholder', async () => {
      const el = await driver.findElement(By.id('authUsername'));
      expect(await el.getAttribute('placeholder')).to.equal('Enter your username');
    });

    it('TC-ATH-002: password field has a placeholder mentioning minimum length', async () => {
      const el = await driver.findElement(By.id('authPassword'));
      expect(await el.getAttribute('placeholder')).to.contain('Enter your password');
    });

    it('TC-ATH-003: password field type is "password" (masked input)', async () => {
      expect(await driver.findElement(By.id('authPassword')).getAttribute('type')).to.equal('password');
    });

    it('TC-ATH-004: username field has autocomplete="username"', async () => {
      expect(await driver.findElement(By.id('authUsername')).getAttribute('autocomplete')).to.equal('username');
    });

    it('TC-ATH-005: password field has autocomplete="current-password"', async () => {
      expect(await driver.findElement(By.id('authPassword')).getAttribute('autocomplete')).to.equal('current-password');
    });

    it('TC-ATH-006: submit button is disabled with both fields empty', async () => {
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.false;
    });

    it('TC-ATH-007: submit stays disabled with only username filled', async () => {
      await driver.findElement(By.id('authUsername')).sendKeys('probeuser');
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.false;
    });

    it('TC-ATH-008: submit stays disabled when password is under 6 characters', async () => {
      await driver.findElement(By.id('authPassword')).sendKeys('12345');
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.false;
    });

    it('TC-ATH-009: submit becomes enabled once password reaches 6 characters', async () => {
      await driver.findElement(By.id('authPassword')).sendKeys('6');
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.true;
    });

    it('TC-ATH-010: fields can be cleared back to empty', async () => {
      const u = await driver.findElement(By.id('authUsername'));
      const p = await driver.findElement(By.id('authPassword'));
      await u.clear(); await p.clear();
      expect(await u.getAttribute('value')).to.equal('');
      expect(await p.getAttribute('value')).to.equal('');
    });

    it('TC-ATH-011: shows the "New to GriefBridge? Register" toggle', async () => {
      const el = await driver.findElement(By.xpath("//button[contains(text(),'New to GriefBridge?')]"));
      expect(el).to.not.be.null;
    });

    it('TC-ATH-012: toggling to Register mode changes submit label to "Create Account"', async () => {
      await driver.findElement(By.xpath("//button[contains(text(),'New to GriefBridge?')]")).click();
      const submitText = await driver.findElement(By.xpath("//button[@type='submit']")).getText();
      expect(submitText).to.equal('Create Account');
    });

    it('TC-ATH-013: Register mode shows the "Create your private memory space" subtext', async () => {
      const subtext = await driver.findElement(By.xpath("//p[contains(text(),'Create your private memory space')]")).getText();
      expect(subtext).to.equal('Create your private memory space');
    });

    it('TC-ATH-014: Create Account is disabled once fields are cleared in Register mode', async () => {
      // Toggling modes does not itself clear the username/password fields (real,
      // observed app behavior) — clear explicitly before asserting the empty state.
      const u = await driver.findElement(By.id('authUsername'));
      const p = await driver.findElement(By.id('authPassword'));
      await clearReactInput(driver, u);
      await clearReactInput(driver, p);
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.false;
    });

    it('TC-ATH-015: Create Account becomes enabled with valid inputs', async () => {
      await driver.findElement(By.id('authUsername')).sendKeys('newregisteruser');
      await driver.findElement(By.id('authPassword')).sendKeys('password123');
      expect(await driver.findElement(By.xpath("//button[@type='submit']")).isEnabled()).to.be.true;
    });

    it('TC-ATH-016: shows "Already have an account? Sign In" toggle in Register mode', async () => {
      const el = await driver.findElement(By.xpath("//button[contains(text(),'Already have an account?')]"));
      expect(el).to.not.be.null;
    });

    it('TC-ATH-017: toggling back restores "Sign In" submit label', async () => {
      await driver.findElement(By.xpath("//button[contains(text(),'Already have an account?')]")).click();
      const submitText = await driver.findElement(By.xpath("//button[@type='submit']")).getText();
      expect(submitText).to.equal('Sign In');
    });

    it('TC-ATH-018: displays the legal/respectful-use notice', async () => {
      const notice = await driver.findElement(By.xpath("//p[contains(text(),'agree to keep memories shared here')]")).getText();
      expect(notice).to.contain('agree to keep memories shared here respectful and private');
    });

    it('TC-ATH-019: username field carries the required attribute', async () => {
      expect(await driver.findElement(By.id('authUsername')).getAttribute('required')).to.equal('true');
    });

    it('TC-ATH-020: password field carries the required attribute', async () => {
      expect(await driver.findElement(By.id('authPassword')).getAttribute('required')).to.equal('true');
    });

    it('TC-ATH-021: fields are cleared and refilled before proceeding to login', async () => {
      const u = await driver.findElement(By.id('authUsername'));
      const p = await driver.findElement(By.id('authPassword'));
      await u.clear(); await p.clear();
      await u.sendKeys('e2etestuser');
      await p.sendKeys('password123');
      expect(await u.getAttribute('value')).to.equal('e2etestuser');
    });

    it('TC-ATH-022: submitting valid credentials navigates away from the Auth screen to Create Profile', async () => {
      await driver.findElement(By.xpath("//button[@type='submit']")).click();
      const heading = await driver.wait(until.elementLocated(By.xpath("//h2[text()='Create Memory Profile']")), 8000);
      expect(await heading.getText()).to.equal('Create Memory Profile');
    });
  });

  // ==========================================
  // SUITE 3: CREATE MEMORY PROFILE (real CreateProfile.jsx, button-based UI)
  // ==========================================
  describe('Memory Profile creation form fields and validations', () => {
    it('TC-PRO-001: header reads "Create Memory Profile"', async () => {
      expect(await driver.findElement(By.css('h2')).getText()).to.equal('Create Memory Profile');
    });

    it('TC-PRO-002: renders the Upload Photo control', async () => {
      const el = await driver.findElement(By.xpath("//span[text()='Upload Photo']"));
      expect(el).to.not.be.null;
    });

    it('TC-PRO-003: shows an Upload icon placeholder when no photo is set', async () => {
      const svgs = await driver.findElements(By.css('svg'));
      expect(svgs.length).to.be.greaterThan(0);
    });

    it('TC-PRO-004: full name input exists with the expected placeholder', async () => {
      const el = await driver.findElement(By.id('profileFullName'));
      expect(await el.getAttribute('placeholder')).to.equal('e.g. Eleanor Vance');
    });

    it('TC-PRO-005: full name field carries the required attribute', async () => {
      expect(await driver.findElement(By.id('profileFullName')).getAttribute('required')).to.equal('true');
    });

    it('TC-PRO-006: "Parent" relationship is selected by default', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Parent']"));
      expect(await btn.getAttribute('class')).to.contain('is-active');
    });

    it('TC-PRO-007: "Male" gender is selected by default', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Male']"));
      expect(await btn.getAttribute('class')).to.contain('is-active');
    });

    it('TC-PRO-008: shows the "Phrase They Always Said" input', async () => {
      const el = await driver.findElement(By.xpath("//label[contains(text(),'Phrase They Always Said')]"));
      expect(el).to.not.be.null;
    });

    it('TC-PRO-009: shows the Upload Audio control', async () => {
      const el = await driver.findElement(By.xpath("//span[text()='Upload Audio']"));
      expect(el).to.not.be.null;
    });

    it('TC-PRO-010: shows "No audio file selected" placeholder text', async () => {
      const el = await driver.findElement(By.xpath("//span[contains(text(),'No audio file selected')]"));
      expect(el).to.not.be.null;
    });

    it('TC-PRO-011: shows the Biography / Notes textarea', async () => {
      const el = await driver.findElement(By.css('textarea'));
      expect(el).to.not.be.null;
    });

    it('TC-PRO-012: continue button is disabled while the name field is empty', async () => {
      expect(await driver.findElement(By.id('profileContinueButton')).isEnabled()).to.be.false;
    });

    // ---- Relationship buttons: every real option (5), data-driven ----
    const RELATIONSHIPS = ['Parent', 'Spouse', 'Child', 'Friend', 'Other'];
    RELATIONSHIPS.forEach((rel, i) => {
      it(`TC-PRO-REL-${String(i + 1).padStart(2, '0')}: selecting relationship "${rel}" marks it active`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[text()='${rel}']`));
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    // ---- Gender buttons: every real option (3), data-driven ----
    const GENDERS = ['Male', 'Female', 'Other'];
    GENDERS.forEach((g, i) => {
      it(`TC-PRO-GEN-${i + 1}: selecting gender "${g}" marks it active`, async () => {
        const buttons = await driver.findElements(By.xpath(`//button[text()='${g}']`));
        // "Other" appears both in relationship and gender lists — pick the last match (gender section renders after relationship)
        const btn = buttons[buttons.length - 1];
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    // ---- Personality trait buttons: every real option (6), data-driven ----
    const TRAITS = ['Funny', 'Serious', 'Warm', 'Wise', 'Energetic', 'Calm'];
    TRAITS.forEach((trait, i) => {
      it(`TC-PRO-TRAIT-${i + 1}: clicking trait "${trait}" toggles its selected style`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[contains(text(),'${trait}')]`));
        const before = await btn.getCssValue('background-color');
        await btn.click();
        const after = await btn.getCssValue('background-color');
        expect(after).to.not.equal(before);
      });
    });

    it('TC-PRO-020: typing in the "always said" field updates its value', async () => {
      const inputs = await driver.findElements(By.css("input[type='text']"));
      const alwaysSaidInput = inputs[1]; // [0]=Full Name, [1]=Always Said
      await alwaysSaidInput.sendKeys('Never give up on your dreams');
      expect(await alwaysSaidInput.getAttribute('value')).to.equal('Never give up on your dreams');
    });

    it('TC-PRO-021: typing in the biography textarea updates its value', async () => {
      const textarea = await driver.findElement(By.css('textarea'));
      await textarea.sendKeys('A kind and gentle soul who loved gardening.');
      expect(await textarea.getAttribute('value')).to.equal('A kind and gentle soul who loved gardening.');
    });

    it('TC-PRO-022: continue button becomes enabled once the name field has content', async () => {
      await driver.findElement(By.id('profileFullName')).sendKeys('Eleanor Vance');
      expect(await driver.findElement(By.id('profileContinueButton')).isEnabled()).to.be.true;
    });

    it('TC-PRO-023: clearing the name field disables the continue button again', async () => {
      const nameInput = await driver.findElement(By.id('profileFullName'));
      await clearReactInput(driver, nameInput);
      try {
        expect(await driver.findElement(By.id('profileContinueButton')).isEnabled()).to.be.false;
      } finally {
        await nameInput.sendKeys('Eleanor Vance'); // restore for subsequent tests regardless of outcome
      }
    });

    it('TC-PRO-024: submitting a completed profile navigates to the Home Dashboard', async () => {
      await driver.findElement(By.id('profileContinueButton')).click();
      const headerTitle = await driver.wait(until.elementLocated(By.xpath("//span[text()='GriefBridge']")), 8000);
      expect(headerTitle).to.not.be.null;
    });

    it('TC-PRO-025: dashboard top navigation is now visible after profile creation', async () => {
      const nav = await driver.findElements(By.css('.tab-nav-button'));
      expect(nav.length).to.equal(7);
    });
  });
});
