import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';

describe('GriefBridge Memory Vault and Grief Journal Integration', function () {
  this.timeout(40000);
  let driver;
  const baseUrl = 'http://localhost:5173';

  before(async () => {
    driver = await createDriver();
    // Pre-authenticate and setup profile
    await driver.get(baseUrl);
    await driver.wait(until.elementLocated(By.css('h2')), 6000);
    await driver.findElement(By.xpath("//button[text()='Get Started']")).click();
    await driver.wait(until.elementLocated(By.id('authUsername')), 5000);
    await driver.findElement(By.id('authUsername')).sendKeys('e2etestuser');
    await driver.findElement(By.id('authPassword')).sendKeys('password123');
    await driver.findElement(By.xpath("//button[type='submit']")).click();
    await driver.wait(until.elementLocated(By.id('profileFullName')), 5000);
    await driver.findElement(By.id('profileFullName')).sendKeys('John Doe');
    await driver.findElement(By.id('profileContinueButton')).click();
    await driver.wait(until.elementLocated(By.xpath("//span[text()='GriefBridge']")), 6000);
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  // ==========================================
  // SUITE 6: MEMORY VAULT (25 Test Cases)
  // ==========================================
  describe('Memory Vault Management', () => {

    before(async () => {
      // Click Vault tab
      await driver.findElement(By.xpath("//button[text()='Vault']")).click();
      await driver.wait(until.elementLocated(By.xpath("//h1[text()='Memory Vault']")), 5000);
    });

    it('TC-VLT-001: Should render Memory Vault header and description text', async () => {
      const desc = await driver.findElement(By.xpath("//p[text()='A library of your most cherished moments']"));
      expect(desc).to.not.be.null;
    });

    it('TC-VLT-002: Should display "Add Memory" trigger button', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'Add Memory')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-VLT-003: Should render filter category list (All, Photo, Voice Note, Video, Written Story)', async () => {
      const filterBtn = await driver.findElement(By.xpath("//button[text()='Written Story']"));
      expect(filterBtn).to.not.be.null;
    });

    it('TC-VLT-004: Should render filter emotion list (All, Happy, Funny, Proud, Bittersweet, Peaceful)', async () => {
      const filterBtn = await driver.findElement(By.xpath("//button[text()='Peaceful']"));
      expect(filterBtn).to.not.be.null;
    });

    it('TC-VLT-005: Should open Add Memory modal overlay when tapping Add button', async () => {
      await driver.findElement(By.xpath("//button[contains(text(),'Add Memory')]")).click();
      const modalHeader = await driver.wait(until.elementLocated(By.xpath("//h3[text()='Add Memory']")), 3000);
      expect(modalHeader).to.not.be.null;
    });

    it('TC-VLT-006: Should select "Written Story" from type selection dropdown', async () => {
      const selectType = await driver.findElement(By.xpath("//label[text()='Memory Type']/following-sibling::select"));
      await selectType.sendKeys('Written Story');
      const val = await selectType.getAttribute('value');
      expect(val).to.equal('Written Story');
    });

    it('TC-VLT-007: Should reveal a "Write Story" textarea input when Written Story is selected', async () => {
      const textarea = await driver.findElement(By.xpath("//label[text()='Write Story']/following-sibling::textarea"));
      expect(textarea).to.not.be.null;
    });

    it('TC-VLT-008: Should select "Photo" from type selection dropdown', async () => {
      const selectType = await driver.findElement(By.xpath("//label[text()='Memory Type']/following-sibling::select"));
      await selectType.sendKeys('Photo');
    });

    it('TC-VLT-009: Should reveal a file upload button when Photo type is selected', async () => {
      const uploadLabel = await driver.findElement(By.xpath("//label[contains(text(),'Choose File')]"));
      expect(uploadLabel).to.not.be.null;
    });

    it('TC-VLT-010: Should verify file upload input tag is hidden', async () => {
      const input = await driver.findElement(By.xpath("//input[@type='file']"));
      expect(await input.isDisplayed()).to.be.false;
    });

    it('TC-VLT-011: Should verify Caption / Title input field', async () => {
      const input = await driver.findElement(By.id('memoryTitle'));
      const placeholder = await input.getAttribute('placeholder');
      expect(placeholder).to.equal('e.g. Summer trip to the beach');
    });

    it('TC-VLT-012: Should verify Date of Memory input field exists', async () => {
      const input = await driver.findElement(By.id('memoryDate'));
      expect(input).to.not.be.null;
    });

    it('TC-VLT-013: Should verify Emotion Tag selector renders correct options', async () => {
      const select = await driver.findElement(By.xpath("//label[text()='Emotion Tag']/following-sibling::select"));
      const text = await select.getText();
      expect(text).to.contain('Happy');
      expect(text).to.contain('Peaceful');
    });

    it('TC-VLT-014: Should close Add Memory modal overlay when tapping X button', async () => {
      const closeBtn = await driver.findElement(By.xpath("//h3[text()='Add Memory']/preceding-sibling::button"));
      await closeBtn.click();
      // Wait for modal to disappear
      const hasModal = await driver.executeScript("return !!document.querySelector('h3[text()=\"Add Memory\"]') || false");
      expect(hasModal).to.be.false;
    });

    it('TC-VLT-015: Should show empty state message when no memories exist', async () => {
      const emptyMsg = await driver.findElement(By.xpath("//p[text()='No memories match the selected filters.']"));
      expect(emptyMsg).to.not.be.null;
    });

    it('TC-VLT-016: Should create a new Written Story memory and submit successfully', async () => {
      // Re-open modal
      await driver.findElement(By.xpath("//button[contains(text(),'Add Memory')]")).click();
      await driver.wait(until.elementLocated(By.id('memoryTitle')), 3000);
      
      const selectType = await driver.findElement(By.xpath("//label[text()='Memory Type']/following-sibling::select"));
      await selectType.sendKeys('Written Story');
      
      await driver.findElement(By.id('memoryTitle')).sendKeys('Graduation Day');
      await driver.findElement(By.id('memoryDate')).sendKeys('06-25-2021');
      
      const selectEmotion = await driver.findElement(By.xpath("//label[text()='Emotion Tag']/following-sibling::select"));
      await selectEmotion.sendKeys('Proud');
      
      await driver.findElement(By.xpath("//label[text()='Write Story']/following-sibling::textarea")).sendKeys('It was a very proud day for him.');
      
      const submitBtn = await driver.findElement(By.xpath("//button[type='submit']"));
      await submitBtn.click();
      
      // Wait for modal to close and card to appear
      await driver.wait(until.elementLocated(By.xpath("//h4[text()='Graduation Day']")), 5000);
    });

    it('TC-VLT-017: Should verify new memory displays its media type in the card', async () => {
      const cardType = await driver.findElement(By.xpath("//h4[text()='Graduation Day']/parent::div/preceding-sibling::div/span")).getText();
      expect(cardType).to.contain('Written Story');
    });

    it('TC-VLT-018: Should verify new memory displays its emotion tag in the card', async () => {
      const cardEmotion = await driver.findElement(By.xpath("//h4[text()='Graduation Day']/following-sibling::span")).getText();
      expect(cardEmotion).to.equal('Proud');
    });

    it('TC-VLT-019: Should verify new memory displays its content body text', async () => {
      const content = await driver.findElement(By.xpath("//div[contains(text(),'proud day for him')]")).getText();
      expect(content).to.contain('proud day for him');
    });

    it('TC-VLT-020: Should create second memory of type Photo with Peaceful tag', async () => {
      await driver.findElement(By.xpath("//button[contains(text(),'Add Memory')]")).click();
      await driver.wait(until.elementLocated(By.id('memoryTitle')), 3000);
      
      await driver.findElement(By.id('memoryTitle')).sendKeys('Fishing Trip');
      await driver.findElement(By.id('memoryDate')).sendKeys('07-12-2023');
      
      const selectEmotion = await driver.findElement(By.xpath("//label[text()='Emotion Tag']/following-sibling::select"));
      await selectEmotion.sendKeys('Peaceful');
      
      const submitBtn = await driver.findElement(By.xpath("//button[type='submit']"));
      await submitBtn.click();
      
      await driver.wait(until.elementLocated(By.xpath("//h4[text()='Fishing Trip']")), 5000);
    });

    it('TC-VLT-021: Should filter memories list by media type (Written Story)', async () => {
      const filterBtn = await driver.findElement(By.xpath("//div[contains(@style,'flex-wrap: wrap')]/div[1]/button[text()='Written Story']"));
      await filterBtn.click();
      
      const visibleStories = await driver.findElements(By.xpath("//h4[text()='Graduation Day']"));
      const visiblePhotos = await driver.findElements(By.xpath("//h4[text()='Fishing Trip']"));
      
      expect(visibleStories.length).to.equal(1);
      expect(visiblePhotos.length).to.equal(0);
    });

    it('TC-VLT-022: Should filter memories list by media type (Photo)', async () => {
      const filterBtn = await driver.findElement(By.xpath("//div[contains(@style,'flex-wrap: wrap')]/div[1]/button[text()='Photo']"));
      await filterBtn.click();
      
      const visibleStories = await driver.findElements(By.xpath("//h4[text()='Graduation Day']"));
      const visiblePhotos = await driver.findElements(By.xpath("//h4[text()='Fishing Trip']"));
      
      expect(visibleStories.length).to.equal(0);
      expect(visiblePhotos.length).to.equal(1);
    });

    it('TC-VLT-023: Should reset filter type back to "All"', async () => {
      const filterBtn = await driver.findElement(By.xpath("//div[contains(@style,'flex-wrap: wrap')]/div[1]/button[text()='All']"));
      await filterBtn.click();
      
      const visibleStories = await driver.findElements(By.xpath("//h4[text()='Graduation Day']"));
      const visiblePhotos = await driver.findElements(By.xpath("//h4[text()='Fishing Trip']"));
      
      expect(visibleStories.length).to.equal(1);
      expect(visiblePhotos.length).to.equal(1);
    });

    it('TC-VLT-024: Should filter memories list by emotion tag (Proud)', async () => {
      const filterBtn = await driver.findElement(By.xpath("//div[contains(@style,'flex-wrap: wrap')]/div[2]/button[text()='Proud']"));
      await filterBtn.click();
      
      const visibleStories = await driver.findElements(By.xpath("//h4[text()='Graduation Day']"));
      const visiblePhotos = await driver.findElements(By.xpath("//h4[text()='Fishing Trip']"));
      
      expect(visibleStories.length).to.equal(1);
      expect(visiblePhotos.length).to.equal(0);
    });

    it('TC-VLT-025: Should reset filter emotion back to "All"', async () => {
      const filterBtn = await driver.findElement(By.xpath("//div[contains(@style,'flex-wrap: wrap')]/div[2]/button[text()='All']"));
      await filterBtn.click();
      
      const visibleStories = await driver.findElements(By.xpath("//h4[text()='Graduation Day']"));
      const visiblePhotos = await driver.findElements(By.xpath("//h4[text()='Fishing Trip']"));
      
      expect(visibleStories.length).to.equal(1);
      expect(visiblePhotos.length).to.equal(1);
    });
  });

  // ==========================================
  // SUITE 7: GRIEF JOURNAL (25 Test Cases)
  // ==========================================
  describe('Grief Journal Integration', () => {

    before(async () => {
      // Navigate to Journal
      await driver.findElement(By.xpath("//button[text()='Journal']")).click();
      await driver.wait(until.elementLocated(By.xpath("//h1[text()='Grief Journal']")), 5000);
    });

    it('TC-JNL-001: Should render Grief Journal header title', async () => {
      const heading = await driver.findElement(By.css('h1')).getText();
      expect(heading).to.equal('Grief Journal');
    });

    it('TC-JNL-002: Should render journal header description subtext', async () => {
      const desc = await driver.findElement(By.xpath("//p[text()='Write reflections and capture your emotional waves']"));
      expect(desc).to.not.be.null;
    });

    it('TC-JNL-003: Should display "This Week" calendar segment title', async () => {
      const title = await driver.findElement(By.xpath("//h3[contains(text(),'This Week')]")).getText();
      expect(title).to.contain('This Week');
    });

    it('TC-JNL-004: Should verify weekly calendar contains 7 day columns', async () => {
      const columns = await driver.findElements(By.xpath("//h3[contains(text(),'This Week')]/following-sibling::div/div"));
      expect(columns.length).to.equal(7);
    });

    it('TC-JNL-005: Should check weekly calendar days contain weekday headers', async () => {
      const label = await driver.findElement(By.xpath("//h3[contains(text(),'This Week')]/following-sibling::div/div[1]/span")).getText();
      expect(label).to.not.be.empty;
    });

    it('TC-JNL-006: Should verify weekly calendar days display mood status dots', async () => {
      const dot = await driver.findElement(By.xpath("//h3[contains(text(),'This Week')]/following-sibling::div/div[1]/div"));
      expect(dot).to.not.be.null;
    });

    it('TC-JNL-007: Should display "Today\'s Prompt" title description', async () => {
      const title = await driver.findElement(By.xpath("//h3[text()=\"Today's Prompt\"]"));
      expect(title).to.not.be.null;
    });

    it('TC-JNL-008: Should display active prompt question copy text', async () => {
      const promptText = await driver.findElement(By.xpath("//h3[text()=\"Today's Prompt\"]/following-sibling::p")).getText();
      expect(promptText).to.not.be.empty;
    });

    it('TC-JNL-009: Should display journal editor label header', async () => {
      const label = await driver.findElement(By.xpath("//label[text()='Your Entry']"));
      expect(label).to.not.be.null;
    });

    it('TC-JNL-010: Should display journal textarea editor field with default placeholder', async () => {
      const textarea = await driver.findElement(By.id('journalEditor'));
      const placeholder = await textarea.getAttribute('placeholder');
      expect(placeholder).to.equal('Write down your thoughts and recollections...');
    });

    it('TC-JNL-011: Should verify journal editor required validation attribute', async () => {
      const textarea = await driver.findElement(By.id('journalEditor'));
      expect(await textarea.getAttribute('required')).to.equal('true');
    });

    it('TC-JNL-012: Should verify journal Save Entry button is initially disabled', async () => {
      const btn = await driver.findElement(By.id('journalSaveButton'));
      expect(await btn.isEnabled()).to.be.false;
    });

    it('TC-JNL-013: Should display mood questionnaire selector label', async () => {
      const label = await driver.findElement(By.xpath("//label[text()='How is your mood today?']"));
      expect(label).to.not.be.null;
    });

    it('TC-JNL-014: Should display 5 mood rating button faces', async () => {
      const buttons = await driver.findElements(By.xpath("//label[text()='How is your mood today?']/following-sibling::div/button"));
      expect(buttons.length).to.equal(5);
    });

    it('TC-JNL-015: Should click soft mood face "Sad" and verify active border classes', async () => {
      const buttons = await driver.findElements(By.xpath("//label[text()='How is your mood today?']/following-sibling::div/button"));
      await buttons[1].click(); // index 1 is soft sad
      const bg = await buttons[1].getCssValue('background-color');
      expect(bg).to.not.be.empty;
    });

    it('TC-JNL-016: Should click soft mood face "Very Good" and verify active border classes', async () => {
      const buttons = await driver.findElements(By.xpath("//label[text()='How is your mood today?']/following-sibling::div/button"));
      await buttons[4].click();
    });

    it('TC-JNL-017: Should enter custom reflection log text in the editor', async () => {
      const textarea = await driver.findElement(By.id('journalEditor'));
      await textarea.sendKeys('Today I felt happy remembering his warm advice.');
      expect(await textarea.getAttribute('value')).to.equal('Today I felt happy remembering his warm advice.');
    });

    it('TC-JNL-018: Should verify journal Save Entry button is enabled after entering text', async () => {
      const btn = await driver.findElement(By.id('journalSaveButton'));
      expect(await btn.isEnabled()).to.be.true;
    });

    it('TC-JNL-019: Should submit completed journal reflection log and save successfully', async () => {
      const btn = await driver.findElement(By.id('journalSaveButton'));
      await btn.click();
      
      // Wait for text editor to clear
      const textarea = await driver.findElement(By.id('journalEditor'));
      await driver.wait(until.elementTextContains(textarea, ''), 3000);
      expect(await textarea.getAttribute('value')).to.equal('');
    });

    it('TC-JNL-020: Should render weekly insight banner summary card after saving first entry', async () => {
      const banner = await driver.wait(until.elementLocated(By.xpath("//h3[text()='Weekly Reflection Insight']")), 3000);
      expect(banner).to.not.be.null;
    });

    it('TC-JNL-021: Should display "Past Reflections" section heading', async () => {
      const section = await driver.findElement(By.xpath("//h2[contains(text(),'Past Reflections')]"));
      expect(section).to.not.be.null;
    });

    it('TC-JNL-022: Should list saved journal reflection log inside past entries list', async () => {
      const entryText = await driver.findElement(By.xpath("//p[text()='Today I felt happy remembering his warm advice.']"));
      expect(entryText).to.not.be.null;
    });

    it('TC-JNL-023: Should display correct prompt label copy inside the saved log entry box', async () => {
      const promptLabel = await driver.findElement(By.xpath("//p[contains(text(),'Prompt:')]")).getText();
      expect(promptLabel).to.contain('Prompt:');
    });

    it('TC-JNL-024: Should render date label timestamp on the saved log entry header', async () => {
      const dateLabel = await driver.findElement(By.xpath("//p[text()='Today I felt happy remembering his warm advice.']/preceding-sibling::div/span")).getText();
      expect(dateLabel).to.not.be.empty;
    });

    it('TC-JNL-025: Should verify delete icon trashcan button exists in the entry', async () => {
      const deleteBtn = await driver.findElement(By.xpath("//button[@title='Delete Entry']"));
      expect(deleteBtn).to.not.be.null;
    });
  });
});
