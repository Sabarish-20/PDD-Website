import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';
import { resetBackend, loginAndCreateProfile, goToTab, clearReactInput } from '../helpers/flow.js';

describe('GriefBridge Dashboard Navigation and Settings Panel', function () {
  this.timeout(40000);
  let driver;

  before(async () => {
    await resetBackend();
    driver = await createDriver();
    await loginAndCreateProfile(driver, { username: 'dashboardtestuser', fullName: 'John Doe' });
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  // ==========================================
  // SUITE 1: HOME DASHBOARD CONTENT (real Dashboard.jsx)
  // ==========================================
  describe('Home Dashboard content', () => {
    it('TC-DSH-001: page heading greets using the real profile name (lowercased template)', async () => {
      const heading = await driver.findElement(By.css('h1')).getText();
      expect(heading.toLowerCase()).to.contain('john doe');
    });

    it('TC-DSH-002: displays the profile full name in the featured card', async () => {
      const el = await driver.findElement(By.xpath("//h2[contains(text(),'John Doe')]"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-003: displays the relationship label in the featured card', async () => {
      const el = await driver.findElement(By.xpath("//p[contains(text(),'Relationship:')]"));
      expect(await el.getText()).to.contain('Parent');
    });

    it('TC-DSH-004: shows the "Edit Profile" quick action in the featured card', async () => {
      const el = await driver.findElement(By.xpath("//button[contains(text(),'Edit Profile')]"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-005: shows the "Chat Companion" quick-action card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Chat Companion']"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-006: shows the "Voice Call" quick-action card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Voice Call']"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-007: shows the "Grief Journal" quick-action card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Grief Journal']"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-008: shows the "Memory Vault" quick-action card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Memory Vault']"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-009: shows the "Memory of the Day" section heading', async () => {
      const el = await driver.findElement(By.xpath("//h3[contains(text(),'Memory of the Day')]"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-010: shows the empty-vault message when no memories exist yet', async () => {
      const el = await driver.findElement(By.xpath("//p[contains(text(),'memory vault is currently empty')]"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-011: shows the "Add Your First Memory" call-to-action when empty', async () => {
      const el = await driver.findElement(By.xpath("//span[text()='Add Your First Memory']"));
      expect(el).to.not.be.null;
    });

    it('TC-DSH-012: page footer displays the GriefBridge copyright notice', async () => {
      const el = await driver.findElement(By.css('.footer-layout'));
      expect(await el.getText()).to.contain('GriefBridge');
    });

    it('TC-DSH-013: header logo/name is clickable and returns to Home from elsewhere', async () => {
      await goToTab(driver, 'Settings');
      const logo = await driver.findElement(By.xpath("//span[text()='GriefBridge']"));
      await logo.click();
      const heading = await driver.wait(until.elementLocated(By.css('h1')), 5000);
      expect((await heading.getText()).toLowerCase()).to.contain('john doe');
    });

    it('TC-DSH-014: clicking the "Chat Companion" card navigates to the Chat tab', async () => {
      await driver.findElement(By.xpath("//h3[text()='Chat Companion']")).click();
      await driver.wait(until.elementLocated(By.id('chatInput')), 5000);
      await goToTab(driver, 'Home'); // return for subsequent tests
    });

    it('TC-DSH-015: clicking the "Memory Vault" card navigates to the Vault tab', async () => {
      await driver.findElement(By.xpath("//h3[text()='Memory Vault']")).click();
      await driver.wait(until.elementLocated(By.id('vaultAddMemoryButton')), 5000);
      await goToTab(driver, 'Home');
    });
  });

  // ==========================================
  // SUITE 2: TOP NAVIGATION (real App.jsx .tab-nav)
  // ==========================================
  describe('Top navigation bar (.tab-nav)', () => {
    it('TC-NAV-001: renders exactly 7 top-nav tab buttons', async () => {
      const nav = await driver.findElements(By.css('.tab-nav-button'));
      expect(nav.length).to.equal(7);
    });

    const TABS = ['Home', 'Chat', 'Call', 'Journal', 'Vault', 'Family', 'Settings'];
    TABS.forEach((label, i) => {
      it(`TC-NAV-TAB-${i + 1}: top-nav tab "${label}" is clickable and becomes active`, async () => {
        await goToTab(driver, label);
        const buttons = await driver.findElements(By.css('.tab-nav-button'));
        let found = false;
        for (const b of buttons) {
          const text = await b.getText();
          if (text.trim() === label) {
            const cls = await b.getAttribute('class');
            found = cls.includes('is-active');
          }
        }
        expect(found, `expected the "${label}" tab button to carry the is-active class after clicking it`).to.be.true;
      });
    });

    it('TC-NAV-010: user avatar initial reflects the first letter of the username', async () => {
      await goToTab(driver, 'Home');
      const avatarLetter = await driver.findElement(By.xpath("//span[contains(@style,'text-transform: uppercase')]")).getText();
      expect(avatarLetter.toUpperCase()).to.equal('D'); // "dashboardtestuser" -> D
    });
  });

  // ==========================================
  // SUITE 3: MOBILE BOTTOM NAVIGATION (real App.jsx .bottom-nav)
  // ==========================================
  describe('Mobile bottom navigation bar (.bottom-nav) — requires a mobile viewport to be visible', () => {
    // The bottom nav is CSS-hidden at desktop widths by design (it's the
    // mobile-only nav bar). Selenium's getText() correctly returns "" for
    // elements that are present in the DOM but not visible, so these checks
    // must run at a real mobile viewport width, matching how this UI is
    // actually used.
    before(async () => {
      // Navigate via the (still-visible) desktop top-nav BEFORE resizing —
      // .tab-nav is CSS-hidden at mobile widths, same as .bottom-nav is at
      // desktop widths, so goToTab() only works pre-resize here.
      await goToTab(driver, 'Home');
      await driver.manage().window().setRect({ width: 390, height: 844 });
    });
    after(async () => {
      await driver.manage().window().setRect({ width: 1280, height: 900 });
    });

    it('TC-BNAV-001: renders exactly 5 bottom-nav buttons', async () => {
      const nav = await driver.findElements(By.css('.bottom-nav-button'));
      expect(nav.length).to.equal(5);
    });

    const BOTTOM_TABS = ['Home', 'Chat', 'Call', 'Journal', 'Vault'];
    BOTTOM_TABS.forEach((label, i) => {
      it(`TC-BNAV-TAB-${i + 1}: bottom-nav "${label}" button is visible with the expected label text at mobile width`, async () => {
        const buttons = await driver.findElements(By.css('.bottom-nav-button'));
        const texts = await Promise.all(buttons.map((b) => b.getText()));
        expect(texts.map((t) => t.trim())).to.include(label);
      });
    });

    it('TC-BNAV-010: clicking a bottom-nav button navigates the same as its top-nav counterpart', async () => {
      const buttons = await driver.findElements(By.css('.bottom-nav-button'));
      for (const b of buttons) {
        const text = await b.getText();
        if (text.trim() === 'Journal') { await b.click(); break; }
      }
      await driver.wait(until.elementLocated(By.id('journalEntryTextarea')), 5000);
      // Return to Home via the bottom-nav itself — .tab-nav (used by goToTab)
      // is CSS-hidden at this mobile viewport width, same as .bottom-nav is
      // hidden at desktop width.
      const homeButtons = await driver.findElements(By.css('.bottom-nav-button'));
      for (const b of homeButtons) {
        const text = await b.getText();
        if (text.trim() === 'Home') { await b.click(); break; }
      }
      await driver.wait(until.elementLocated(By.css('h1')), 5000);
    });

    it('TC-BNAV-011: no horizontal scrolling overflow at mobile width', async () => {
      const noOverflow = await driver.executeScript('return window.innerWidth >= document.documentElement.scrollWidth');
      expect(noOverflow).to.be.true;
    });
  });

  // ==========================================
  // SUITE 4: SETTINGS PAGE (real Settings.jsx)
  // ==========================================
  describe('Settings page', () => {
    before(async () => { await goToTab(driver, 'Settings'); });

    it('TC-SET-001: header reads "Settings & Account"', async () => {
      expect(await driver.findElement(By.css('h1')).getText()).to.equal('Settings & Account');
    });

    it('TC-SET-002: shows the "Edit Memory Profile" card heading', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Edit Memory Profile']"));
      expect(el).to.not.be.null;
    });

    it('TC-SET-003: full name field is pre-filled with the real profile name', async () => {
      const val = await driver.findElement(By.id('settingsFullName')).getAttribute('value');
      expect(val).to.equal('John Doe');
    });

    const RELATIONSHIPS = ['Parent', 'Spouse', 'Sibling', 'Child', 'Grandparent', 'Friend', 'Other'];
    RELATIONSHIPS.forEach((rel, i) => {
      it(`TC-SET-REL-${i + 1}: settings relationship option "${rel}" is selectable`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[text()='${rel}']`));
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    const GENDERS = ['Female', 'Male', 'Other'];
    GENDERS.forEach((g, i) => {
      it(`TC-SET-GEN-${i + 1}: settings gender option "${g}" is selectable`, async () => {
        const buttons = await driver.findElements(By.xpath(`//button[text()='${g}']`));
        const btn = buttons[buttons.length - 1];
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    it('TC-SET-020: updating the full name field reflects the new value', async () => {
      const input = await driver.findElement(By.id('settingsFullName'));
      await clearReactInput(driver, input);
      await input.sendKeys('Eleanor Vance Updated');
      expect(await input.getAttribute('value')).to.equal('Eleanor Vance Updated');
    });

    it('TC-SET-021: "Save Profile Updates" button is present and enabled', async () => {
      const btn = await driver.findElement(By.id('settingsSaveProfileButton'));
      expect(await btn.isEnabled()).to.be.true;
    });

    it('TC-SET-022: saving profile updates dashboard header on return to Home', async () => {
      await driver.findElement(By.id('settingsSaveProfileButton')).click();
      // Settings.jsx calls a real native alert("Profile updated successfully!")
      // on success, which blocks all further WebDriver commands until handled.
      const alert = await driver.wait(until.alertIsPresent(), 4000);
      expect(await alert.getText()).to.equal('Profile updated successfully!');
      await alert.accept();
      await goToTab(driver, 'Home');
      const heading = await driver.wait(until.elementLocated(By.css('h1')), 5000);
      expect((await heading.getText()).toLowerCase()).to.contain('eleanor vance updated');
      await goToTab(driver, 'Settings');
    });

    it('TC-SET-030: shows the "Send Anonymous Feedback" card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Send Anonymous Feedback']"));
      expect(el).to.not.be.null;
    });

    it('TC-SET-031: feedback submit is disabled with empty feedback text', async () => {
      expect(await driver.findElement(By.id('settingsSubmitFeedbackButton')).isEnabled()).to.be.false;
    });

    it('TC-SET-032: typing feedback text enables the submit button', async () => {
      await driver.findElement(By.id('settingsFeedbackText')).sendKeys('This app has been a comfort to use.');
      expect(await driver.findElement(By.id('settingsSubmitFeedbackButton')).isEnabled()).to.be.true;
    });

    it('TC-SET-033: submitting feedback shows the thank-you confirmation', async () => {
      await driver.findElement(By.id('settingsSubmitFeedbackButton')).click();
      const el = await driver.wait(until.elementLocated(By.xpath("//p[contains(text(),'Thank you for your valuable feedback')]")), 4000);
      expect(el).to.not.be.null;
    });

    it('TC-SET-034: feedback field is cleared after successful submission', async () => {
      const val = await driver.findElement(By.id('settingsFeedbackText')).getAttribute('value');
      expect(val).to.equal('');
    });

    it('TC-SET-040: shows the "Switch Profile" card with a Switch button', async () => {
      const el = await driver.findElement(By.xpath("//h4[text()='Switch Profile']"));
      expect(el).to.not.be.null;
      const btn = await driver.findElement(By.xpath("//span[text()='Switch']"));
      expect(btn).to.not.be.null;
    });

    it('TC-SET-041: shows the "Sign Out" card with a Sign Out button', async () => {
      const el = await driver.findElement(By.xpath("//h4[text()='Sign Out']"));
      expect(el).to.not.be.null;
      const btn = await driver.findElement(By.xpath("//span[text()='Sign Out']"));
      expect(btn).to.not.be.null;
    });

    it('TC-SET-042: clicking "Switch Profile" navigates to the Select Profile screen', async () => {
      await driver.findElement(By.xpath("//span[text()='Switch']/..")).click();
      const heading = await driver.wait(until.elementLocated(By.xpath("//h1[text()='Select a Profile']")), 5000);
      expect(heading).to.not.be.null;
    });

    it('TC-SET-043: Select Profile screen shows the existing profile as a selectable card', async () => {
      const el = await driver.findElement(By.xpath("//h3[contains(text(),'Eleanor Vance Updated')]"));
      expect(el).to.not.be.null;
    });

    it('TC-SET-044: Select Profile screen shows an "Add New Profile" card', async () => {
      const el = await driver.findElement(By.xpath("//h3[text()='Add New Profile']"));
      expect(el).to.not.be.null;
    });

    it('TC-SET-045: selecting the existing profile card returns to the Dashboard', async () => {
      await driver.findElement(By.xpath("//h3[contains(text(),'Eleanor Vance Updated')]/..")).click();
      const heading = await driver.wait(until.elementLocated(By.css('h1')), 5000);
      expect(heading).to.not.be.null;
    });
  });
});
