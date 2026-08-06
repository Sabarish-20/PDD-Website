import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';

describe('GriefBridge Chat, Call, and Family Tree Collaborators', function () {
  this.timeout(40000);
  let driver;
  const baseUrl = 'http://localhost:5173';

  before(async () => {
    driver = await createDriver();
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
  // SUITE 8: PERSONALITY CHAT (15 Test Cases)
  // ==========================================
  describe('AI Personality Chat Screen', () => {
    
    before(async () => {
      // Click Chat tab
      await driver.findElement(By.xpath("//button[text()='Chat']")).click();
      await driver.wait(until.elementLocated(By.xpath("//p[contains(text(),'Simulated conversation')]")), 5000);
    });

    it('TC-CHT-001: Should display correct header description subtitle', async () => {
      const desc = await driver.findElement(By.xpath("//p[contains(text(),'Simulated conversation based on')]")).getText();
      expect(desc).to.contain('Simulated conversation based on');
    });

    it('TC-CHT-002: Should render empty state or greeting bubble automatically', async () => {
      const chatBubble = await driver.findElement(By.xpath("//div[contains(text(),'Hi, I am ready to talk')]"));
      expect(chatBubble).to.not.be.null;
    });

    it('TC-CHT-003: Should verify suggestions section header is present', async () => {
      const heading = await driver.findElement(By.xpath("//h4[text()='Suggested Prompts']"));
      expect(heading).to.not.be.null;
    });

    it('TC-CHT-004: Should render 3 prompt suggestions chips', async () => {
      const chips = await driver.findElements(By.xpath("//h4[text()='Suggested Prompts']/following-sibling::div/button"));
      expect(chips.length).to.equal(3);
    });

    it('TC-CHT-005: Should test prompt chip button has descriptive placeholder content text', async () => {
      const text = await (await driver.findElements(By.xpath("//h4[text()='Suggested Prompts']/following-sibling::div/button")))[0].getText();
      expect(text).to.not.be.empty;
    });

    it('TC-CHT-006: Should allow clicking prompt chip and verify text transfers to chat inputs', async () => {
      const chips = await driver.findElements(By.xpath("//h4[text()='Suggested Prompts']/following-sibling::div/button"));
      await chips[0].click();
      // Click immediately sends message, so we expect a new outgoing chat bubble to appear
      const messageList = await driver.findElements(By.xpath("//div[contains(@style,'align-self: flex-end')]"));
      expect(messageList.length).to.be.greaterThanOrEqual(1);
    });

    it('TC-CHT-007: Should wait for and verify mock AI response bubble loading and rendering', async () => {
      // Mock response is loaded asynchronously. Wait for it to appear
      const incomingList = await driver.wait(until.elementsLocated(By.xpath("//div[contains(@style,'align-self: flex-start') and not(contains(text(), 'ready to talk'))]")), 6000);
      expect(incomingList.length).to.be.greaterThanOrEqual(1);
    });

    it('TC-CHT-008: Should check text chat input field presence', async () => {
      const input = await driver.findElement(By.xpath("//input[@placeholder='Type a message to start chatting...']"));
      expect(input).to.not.be.null;
    });

    it('TC-CHT-009: Should enter custom message text into input box', async () => {
      const input = await driver.findElement(By.xpath("//input[@placeholder='Type a message to start chatting...']"));
      await input.sendKeys('How are you today?');
      expect(await input.getAttribute('value')).to.equal('How are you today?');
    });

    it('TC-CHT-010: Should render Send button', async () => {
      const sendBtn = await driver.findElement(By.xpath("//input[@placeholder='Type a message to start chatting...']/following-sibling::button"));
      expect(sendBtn).to.not.be.null;
    });

    it('TC-CHT-011: Should click Send button and submit typed message successfully', async () => {
      const sendBtn = await driver.findElement(By.xpath("//input[@placeholder='Type a message to start chatting...']/following-sibling::button"));
      await sendBtn.click();
      
      const input = await driver.findElement(By.xpath("//input[@placeholder='Type a message to start chatting...']"));
      expect(await input.getAttribute('value')).to.equal('');
    });

    it('TC-CHT-012: Should check custom outgoing message bubble renders correctly', async () => {
      const outgoing = await driver.findElement(By.xpath("//div[text()='How are you today?']"));
      expect(outgoing).to.not.be.null;
    });

    it('TC-CHT-013: Should check custom incoming mock reply renders successfully after delay', async () => {
      const reply = await driver.wait(until.elementLocated(By.xpath("//div[contains(text(),'reply') or contains(text(),'talk') or contains(text(),'conversation')]")), 6000);
      expect(reply).to.not.be.null;
    });

    it('TC-CHT-014: Should check clear chat history button exists', async () => {
      const clearBtn = await driver.findElement(By.xpath("//button[text()='Clear Chat']"));
      expect(clearBtn).to.not.be.null;
    });

    it('TC-CHT-015: Should click Clear Chat and verify conversation returns to empty default', async () => {
      const clearBtn = await driver.findElement(By.xpath("//button[text()='Clear Chat']"));
      await clearBtn.click();
      const outgoing = await driver.findElements(By.xpath("//div[text()='How are you today?']"));
      expect(outgoing.length).to.equal(0);
    });
  });

  // ==========================================
  // SUITE 9: VOICE CALL DIALER (15 Test Cases)
  // ==========================================
  describe('Voice Call Simulator Screen', () => {

    before(async () => {
      // Click Call tab
      await driver.findElement(By.xpath("//button[text()='Call']")).click();
      await driver.wait(until.elementLocated(By.xpath("//p[contains(text(),'Establish connection')]")), 5000);
    });

    it('TC-VCE-001: Should display Voice Call title page', async () => {
      const heading = await driver.findElement(By.css('h1')).getText();
      expect(heading).to.equal('Voice Call');
    });

    it('TC-VCE-002: Should display current voice cloning ID placeholder label', async () => {
      const voiceIdLabel = await driver.findElement(By.xpath("//span[contains(text(),'Active Voice Id')]")).getText();
      expect(voiceIdLabel).to.contain('Active Voice Id:');
    });

    it('TC-VCE-003: Should render the Call button in Ready status mode', async () => {
      const callBtn = await driver.findElement(By.xpath("//button[contains(text(),'Start Call')]"));
      expect(callBtn).to.not.be.null;
    });

    it('TC-VCE-004: Should click Start Call and change connection status to Connecting', async () => {
      await driver.findElement(By.xpath("//button[contains(text(),'Start Call')]")).click();
      const connecting = await driver.findElement(By.xpath("//p[text()='Connecting...']"));
      expect(connecting).to.not.be.null;
    });

    it('TC-VCE-005: Should automatically transition connection status to Connected after delay', async () => {
      const connected = await driver.wait(until.elementLocated(By.xpath("//p[text()='Connected']")), 4000);
      expect(connected).to.not.be.null;
    });

    it('TC-VCE-006: Should display animation pulse signal wave in Connected state', async () => {
      const wave = await driver.findElement(By.xpath("//div[contains(@style,'animation: pulse')]"));
      expect(wave).to.not.be.null;
    });

    it('TC-VCE-007: Should display the voice waveform graph mock canvas', async () => {
      const waveform = await driver.findElement(By.xpath("//div[contains(text(),'Speech Signal waveform')]"));
      expect(waveform).to.not.be.null;
    });

    it('TC-VCE-008: Should check Mute call button element exists during active call', async () => {
      const muteBtn = await driver.findElement(By.xpath("//button[text()='Mute']"));
      expect(muteBtn).to.not.be.null;
    });

    it('TC-VCE-009: Should toggle mute button to Unmute and verify visual status updates', async () => {
      const muteBtn = await driver.findElement(By.xpath("//button[text()='Mute']"));
      await muteBtn.click();
      expect(await muteBtn.getText()).to.equal('Unmute');
    });

    it('TC-VCE-010: Should toggle back mute button to Mute status', async () => {
      const muteBtn = await driver.findElement(By.xpath("//button[text()='Unmute']"));
      await muteBtn.click();
      expect(await muteBtn.getText()).to.equal('Mute');
    });

    it('TC-VCE-011: Should render Speaker controls section heading', async () => {
      const speakerHeader = await driver.findElement(By.xpath("//span[text()='Speaker Options']"));
      expect(speakerHeader).to.not.be.null;
    });

    it('TC-VCE-012: Should toggle Speaker button to "On Headset" mode', async () => {
      const spkBtn = await driver.findElement(By.xpath("//button[text()='Speaker']"));
      await spkBtn.click();
      expect(await spkBtn.getText()).to.equal('Headset');
    });

    it('TC-VCE-013: Should toggle back Speaker button to "On Speaker" mode', async () => {
      const spkBtn = await driver.findElement(By.xpath("//button[text()='Headset']"));
      await spkBtn.click();
      expect(await spkBtn.getText()).to.equal('Speaker');
    });

    it('TC-VCE-014: Should render End Call (Disconnect) red button', async () => {
      const endBtn = await driver.findElement(By.xpath("//button[contains(text(),'End Call')]"));
      expect(endBtn).to.not.be.null;
    });

    it('TC-VCE-015: Should click End Call and verify status transitions back to idle Ready state', async () => {
      const endBtn = await driver.findElement(By.xpath("//button[contains(text(),'End Call')]"));
      await endBtn.click();
      const statusText = await driver.findElement(By.xpath("//p[contains(text(),'Establish connection')]"));
      expect(statusText).to.not.be.null;
    });
  });

  // ==========================================
  // SUITE 10: COLLABORATORS & FAMILY (15 Test Cases)
  // ==========================================
  describe('Family Tree Collaborators Interface', () => {

    before(async () => {
      // Click Family tab
      await driver.findElement(By.xpath("//button[text()='Family']")).click();
      await driver.wait(until.elementLocated(By.xpath("//h1[text()='Family Vault Collaborators']")), 5000);
    });

    it('TC-FAM-001: Should display active page header title', async () => {
      const title = await driver.findElement(By.css('h1')).getText();
      expect(title).to.equal('Family Vault Collaborators');
    });

    it('TC-FAM-002: Should display page instructions subtext', async () => {
      const text = await driver.findElement(By.xpath("//p[text()='Invite loved ones to contribute stories and photos to the vault']"));
      expect(text).to.not.be.null;
    });

    it('TC-FAM-003: Should display invite collaborators card heading', async () => {
      const title = await driver.findElement(By.xpath("//h3[text()='Invite Collaborators']"));
      expect(title).to.not.be.null;
    });

    it('TC-FAM-004: Should render "Copy Invite Link" action button', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'Copy Invite Link')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-FAM-005: Should render "WhatsApp Invite" green action button', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'WhatsApp Invite')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-FAM-006: Should verify empty collaborators state displays notification text', async () => {
      const notice = await driver.findElement(By.xpath("//p[text()='No collaborators added yet.']"));
      expect(notice).to.not.be.null;
    });

    it('TC-FAM-007: Should display Add Collaborator Manually form heading label', async () => {
      const title = await driver.findElement(By.xpath("//h3[text()='Add Collaborator Manually']"));
      expect(title).to.not.be.null;
    });

    it('TC-FAM-008: Should check relative name text input placeholder', async () => {
      const input = await driver.findElement(By.xpath("//input[@placeholder='Enter name (e.g. Aunt Mary)']"));
      expect(await input.getAttribute('placeholder')).to.equal('Enter name (e.g. Aunt Mary)');
    });

    it('TC-FAM-009: Should check relative name text input is marked required', async () => {
      const input = await driver.findElement(By.xpath("//input[@placeholder='Enter name (e.g. Aunt Mary)']"));
      expect(await input.getAttribute('required')).to.equal('true');
    });

    it('TC-FAM-010: Should verify Add Member button is initially disabled for empty field', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Add Member']"));
      expect(await btn.isEnabled()).to.be.false;
    });

    it('TC-FAM-011: Should enter name and enable Add Member button', async () => {
      const input = await driver.findElement(By.xpath("//input[@placeholder='Enter name (e.g. Aunt Mary)']"));
      await input.sendKeys('Uncle Robert');
      const btn = await driver.findElement(By.xpath("//button[text()='Add Member']"));
      expect(await btn.isEnabled()).to.be.true;
    });

    it('TC-FAM-012: Should submit manual collaborator form and add to list successfully', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Add Member']"));
      await btn.click();
      
      const collabName = await driver.wait(until.elementLocated(By.xpath("//h4[text()='Uncle Robert']")), 4000);
      expect(collabName).to.not.be.null;
    });

    it('TC-FAM-013: Should check newly added relative has default 0 memories added counter', async () => {
      const count = await driver.findElement(By.xpath("//h4[text()='Uncle Robert']/following-sibling::p")).getText();
      expect(count).to.equal('0 memories added');
    });

    it('TC-FAM-014: Should click "+ Add Record" button and increment memories count', async () => {
      const recordBtn = await driver.findElement(By.xpath("//h4[text()='Uncle Robert']/parent::div/following-sibling::div/button[contains(text(),'+ Add Record')]"));
      await recordBtn.click();
      
      const count = await driver.wait(until.elementLocated(By.xpath("//h4[text()='Uncle Robert']/following-sibling::p")), 3000);
      expect(await count.getText()).to.equal('1 memories added');
    });

    it('TC-FAM-015: Should render delete remove member button on relative card', async () => {
      const removeBtn = await driver.findElement(By.xpath("//h4[text()='Uncle Robert']/parent::div/following-sibling::div/button[@title='Remove member']"));
      expect(removeBtn).to.not.be.null;
    });
  });
});
