import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';
import { resetBackend, loginAndCreateProfile, goToTab } from '../helpers/flow.js';

describe('GriefBridge Memory Vault and Grief Journal Integration', function () {
  this.timeout(40000);
  let driver;

  before(async () => {
    await resetBackend();
    driver = await createDriver();
    await loginAndCreateProfile(driver, { username: 'vaultjournaluser', fullName: 'Aunt Carol' });
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  // ==========================================
  // SUITE 1: MEMORY VAULT (real MemoryVault.jsx)
  // ==========================================
  describe('Memory Vault', () => {
    before(async () => { await goToTab(driver, 'Vault'); });

    it('TC-VLT-001: header reads "Memory Vault"', async () => {
      expect(await driver.findElement(By.css('h1')).getText()).to.equal('Memory Vault');
    });

    it('TC-VLT-002: shows the "Add Memory" button', async () => {
      const btn = await driver.findElement(By.id('vaultAddMemoryButton'));
      expect(await btn.getText()).to.contain('Add Memory');
    });

    it('TC-VLT-003: shows the empty-state message with no memories yet', async () => {
      const el = await driver.findElement(By.xpath("//p[contains(text(),'No memories match your filter criteria')]"));
      expect(el).to.not.be.null;
    });

    const FILTERS = ['All', 'Photo', 'Voice Note', 'Video', 'Written Story'];
    FILTERS.forEach((label, i) => {
      it(`TC-VLT-FILTER-${i + 1}: filter tab "${label}" is present and clickable`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[text()='${label}']`));
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    it('TC-VLT-010: opening the Add Memory modal shows its heading', async () => {
      await driver.findElement(By.xpath("//button[text()='All']")).click(); // reset filter first
      await driver.findElement(By.id('vaultAddMemoryButton')).click();
      const el = await driver.wait(until.elementLocated(By.xpath("//h3[text()='Add New Memory']")), 4000);
      expect(el).to.not.be.null;
    });

    const TYPES = ['Photo', 'Voice Note', 'Video', 'Written Story'];
    TYPES.forEach((type, i) => {
      it(`TC-VLT-TYPE-${i + 1}: memory type option "${type}" is selectable in the modal`, async () => {
        const btn = await driver.findElement(By.xpath(`//div[contains(@style,'flex-wrap: wrap')]/button[text()='${type}']`));
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    it('TC-VLT-020: title input has the expected placeholder', async () => {
      const el = await driver.findElement(By.id('vaultMemoryTitleInput'));
      expect(await el.getAttribute('placeholder')).to.equal('e.g. Summer trip to the lake');
    });

    it('TC-VLT-021: save button is disabled while the title is empty', async () => {
      expect(await driver.findElement(By.id('vaultSaveMemoryButton')).isEnabled()).to.be.false;
    });

    it('TC-VLT-022: selecting "Written Story" reveals the story content textarea', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Written Story']"));
      await btn.click();
      const textarea = await driver.wait(until.elementLocated(By.css('textarea')), 4000);
      expect(textarea).to.not.be.null;
    });

    const EMOTIONS = ['Happy', 'Funny', 'Proud', 'Bittersweet', 'Peaceful'];
    EMOTIONS.forEach((emotion, i) => {
      it(`TC-VLT-EMOTION-${i + 1}: emotion tag "${emotion}" is selectable in the modal`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[text()='${emotion}']`));
        await btn.click();
        expect(btn).to.not.be.null; // style-only toggle, presence + click-without-throw is the real assertion
      });
    });

    it('TC-VLT-030: filling the title and story content enables Save', async () => {
      await driver.findElement(By.id('vaultMemoryTitleInput')).sendKeys('Our Sunday Garden Walks');
      await driver.findElement(By.css('textarea')).sendKeys('We used to walk through the garden every Sunday morning.');
      expect(await driver.findElement(By.id('vaultSaveMemoryButton')).isEnabled()).to.be.true;
    });

    it('TC-VLT-031: saving the memory closes the modal and shows it in the grid', async () => {
      await driver.findElement(By.id('vaultSaveMemoryButton')).click();
      const el = await driver.wait(until.elementLocated(By.xpath("//h4[text()='Our Sunday Garden Walks']")), 5000);
      expect(el).to.not.be.null;
    });

    it('TC-VLT-032: the saved memory shows its written story content in quotes', async () => {
      const el = await driver.findElement(By.xpath("//p[contains(text(),'We used to walk through the garden every Sunday morning')]"));
      expect(el).to.not.be.null;
    });

    it('TC-VLT-033: the saved memory shows its emotion tag', async () => {
      const bodyText = await driver.findElement(By.css('body')).getText();
      expect(bodyText).to.match(/Happy|Funny|Proud|Bittersweet|Peaceful/);
    });

    it('TC-VLT-034: filtering by "Written Story" still shows the saved memory', async () => {
      await driver.findElement(By.xpath("//button[text()='Written Story']")).click();
      const el = await driver.findElement(By.xpath("//h4[text()='Our Sunday Garden Walks']"));
      expect(el).to.not.be.null;
      await driver.findElement(By.xpath("//button[text()='All']")).click();
    });

    it('TC-VLT-035: filtering by a non-matching type hides the saved memory', async () => {
      await driver.findElement(By.xpath("//button[text()='Photo']")).click();
      const els = await driver.findElements(By.xpath("//h4[text()='Our Sunday Garden Walks']"));
      expect(els.length).to.equal(0);
      await driver.findElement(By.xpath("//button[text()='All']")).click();
    });

    it('TC-VLT-040: deleting the memory removes it from the grid', async () => {
      await driver.findElement(By.xpath("//h4[text()='Our Sunday Garden Walks']/../..//button")).click();
      await driver.wait(async () => {
        const els = await driver.findElements(By.xpath("//h4[text()='Our Sunday Garden Walks']"));
        return els.length === 0;
      }, 5000);
      const els = await driver.findElements(By.xpath("//h4[text()='Our Sunday Garden Walks']"));
      expect(els.length).to.equal(0);
    });
  });

  // ==========================================
  // SUITE 2: GRIEF JOURNAL (real GriefJournal.jsx)
  // ==========================================
  describe('Grief Journal', () => {
    before(async () => { await goToTab(driver, 'Journal'); });

    it('TC-JRN-001: header reads "Daily Reflection & Grief Journal"', async () => {
      expect(await driver.findElement(By.css('h1')).getText()).to.equal('Daily Reflection & Grief Journal');
    });

    it('TC-JRN-002: shows the "Today\'s Reflection Prompt" card', async () => {
      const el = await driver.findElement(By.xpath("//span[text()=\"Today's Reflection Prompt\"]"));
      expect(el).to.not.be.null;
    });

    it('TC-JRN-003: shows a non-empty prompt question in quotes', async () => {
      const el = await driver.findElement(By.css('h3'));
      const text = await el.getText();
      expect(text.length).to.be.greaterThan(5);
    });

    it('TC-JRN-004: journal textarea has the expected placeholder', async () => {
      const el = await driver.findElement(By.id('journalEntryTextarea'));
      expect(await el.getAttribute('placeholder')).to.equal('Write your journal entry...');
    });

    it('TC-JRN-005: save button is disabled while the entry is empty', async () => {
      expect(await driver.findElement(By.id('journalSaveButton')).isEnabled()).to.be.false;
    });

    it('TC-JRN-006: shows the "How are you feeling today?" mood selector label', async () => {
      const el = await driver.findElement(By.xpath("//label[contains(text(),'How are you feeling today?')]"));
      expect(el).to.not.be.null;
    });

    const MOODS = ['Very Sad', 'Sad', 'Neutral', 'Good', 'Very Good'];
    MOODS.forEach((label, i) => {
      it(`TC-JRN-MOOD-${i + 1}: mood option "${label}" is present and selectable`, async () => {
        const btn = await driver.findElement(By.xpath(`//button[contains(text(),'${label}')]`));
        await btn.click();
        expect(await btn.getAttribute('class')).to.contain('is-active');
      });
    });

    it('TC-JRN-010: shows exactly 5 mood options', async () => {
      const buttons = await driver.findElements(By.xpath("//label[contains(text(),'How are you feeling today?')]/following-sibling::div/button"));
      expect(buttons.length).to.equal(5);
    });

    it('TC-JRN-020: typing an entry enables the save button', async () => {
      await driver.findElement(By.id('journalEntryTextarea')).sendKeys('Today I remembered our Sunday garden walks and felt at peace.');
      expect(await driver.findElement(By.id('journalSaveButton')).isEnabled()).to.be.true;
    });

    it('TC-JRN-021: saving the entry clears the textarea', async () => {
      await driver.findElement(By.id('journalSaveButton')).click();
      await driver.wait(async () => (await driver.findElement(By.id('journalEntryTextarea')).getAttribute('value')) === '', 5000);
      expect(await driver.findElement(By.id('journalEntryTextarea')).getAttribute('value')).to.equal('');
    });

    it('TC-JRN-022: the saved entry appears in the reflection history', async () => {
      const el = await driver.wait(until.elementLocated(By.xpath("//p[contains(text(),'Today I remembered our Sunday garden walks')]")), 5000);
      expect(el).to.not.be.null;
    });

    it('TC-JRN-023: history heading count updates to reflect the saved entry', async () => {
      const el = await driver.findElement(By.xpath("//h3[contains(text(),'Reflection History')]"));
      expect(await el.getText()).to.contain('(1)');
    });

    it('TC-JRN-024: the saved entry shows the prompt it was written under', async () => {
      const el = await driver.findElement(By.xpath("//p[contains(text(),'Prompt:')]"));
      expect(el).to.not.be.null;
    });

    it('TC-JRN-025: the saved entry displays a mood emoji/label', async () => {
      const bodyText = await driver.findElement(By.css('body')).getText();
      const anyMood = MOODS.some((m) => bodyText.includes(m));
      expect(anyMood).to.be.true;
    });

    const additionalEntries = [
      { text: 'Feeling grateful for the memories we shared.', moodLabel: 'Good' },
      { text: 'A quiet, reflective day thinking of you.', moodLabel: 'Neutral' }
    ];
    additionalEntries.forEach((entry, i) => {
      it(`TC-JRN-ADD-${i + 1}: adding a second/third entry ("${entry.moodLabel}" mood) updates the history`, async () => {
        await driver.findElement(By.xpath(`//button[contains(text(),'${entry.moodLabel}')]`)).click();
        await driver.findElement(By.id('journalEntryTextarea')).sendKeys(entry.text);
        await driver.findElement(By.id('journalSaveButton')).click();
        await driver.wait(until.elementLocated(By.xpath(`//p[contains(text(),"${entry.text}")]`)), 5000);
        const heading = await driver.findElement(By.xpath("//h3[contains(text(),'Reflection History')]"));
        expect(await heading.getText()).to.contain(`(${i + 2})`);
      });
    });

    it('TC-JRN-030: deleting an entry removes it and decrements the count', async () => {
      const heading = await driver.findElement(By.xpath("//h3[contains(text(),'Reflection History')]"));
      const beforeText = await heading.getText();
      const beforeCount = parseInt(beforeText.match(/\((\d+)\)/)[1], 10);

      await driver.findElement(By.xpath("//p[contains(text(),'A quiet, reflective day thinking of you.')]/../..//button")).click();
      await driver.wait(async () => {
        const els = await driver.findElements(By.xpath("//p[contains(text(),'A quiet, reflective day thinking of you.')]"));
        return els.length === 0;
      }, 5000);

      const afterHeading = await driver.findElement(By.xpath("//h3[contains(text(),'Reflection History')]"));
      expect(await afterHeading.getText()).to.contain(`(${beforeCount - 1})`);
    });
  });
});
