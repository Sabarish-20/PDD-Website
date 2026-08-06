import { expect } from 'chai';
import { By, until } from 'selenium-webdriver';
import { createDriver } from '../conf.js';

describe('GriefBridge Dashboard Navigation and Settings Panel', function () {
  this.timeout(40000);
  let driver;
  const baseUrl = 'http://localhost:5173';

  before(async () => {
    driver = await createDriver();
    // Pre-authenticate by going through onboarding, login and profile creation
    await driver.get(baseUrl);
    
    // Splash screen wait
    await driver.wait(until.elementLocated(By.css('h2')), 6000);
    
    // Onboarding Get Started
    await driver.findElement(By.xpath("//button[text()='Get Started']")).click();
    
    // Auth Login
    await driver.wait(until.elementLocated(By.id('authUsername')), 5000);
    await driver.findElement(By.id('authUsername')).sendKeys('e2etestuser');
    await driver.findElement(By.id('authPassword')).sendKeys('password123');
    await driver.findElement(By.xpath("//button[type='submit']")).click();
    
    // Profile creation
    await driver.wait(until.elementLocated(By.id('profileFullName')), 5000);
    await driver.findElement(By.id('profileFullName')).sendKeys('John Doe');
    await driver.findElement(By.id('profileContinueButton')).click();
    
    // Wait for Dashboard
    await driver.wait(until.elementLocated(By.xpath("//span[text()='GriefBridge']")), 6000);
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  // ==========================================
  // SUITE 3: HOME DASHBOARD (15 Test Cases)
  // ==========================================
  describe('Home Dashboard Interface', () => {

    it('TC-DSH-001: Should display dashboard page title containing relative target name', async () => {
      const heading = await driver.findElement(By.css('h1')).getText();
      expect(heading.toLowerCase()).to.contain('memory space');
    });

    it('TC-DSH-002: Should display relative full name header in dashboard card', async () => {
      const label = await driver.findElement(By.xpath("//h2[contains(text(),'John Doe')]"));
      expect(label).to.not.be.null;
    });

    it('TC-DSH-003: Should display active collaborator badge', async () => {
      const element = await driver.findElement(By.xpath("//span[contains(text(),'Active')]"));
      expect(element).to.not.be.null;
    });

    it('TC-DSH-004: Should show quick-action box "Open Vault"', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'Open Vault')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-DSH-005: Should show quick-action box "Write Journal"', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'Write Journal')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-DSH-006: Should show quick-action box "Call Voice"', async () => {
      const btn = await driver.findElement(By.xpath("//button[contains(text(),'Call Voice')]"));
      expect(btn).to.not.be.null;
    });

    it('TC-DSH-007: Should display memories count statistic card', async () => {
      const countCard = await driver.findElement(By.xpath("//div[contains(text(),'Vault Memories')]/following-sibling::div"));
      expect(await countCard.getText()).to.equal('0');
    });

    it('TC-DSH-008: Should display journal reflections count statistic card', async () => {
      const countCard = await driver.findElement(By.xpath("//div[contains(text(),'Journal Logs')]/following-sibling::div"));
      expect(await countCard.getText()).to.equal('0');
    });

    it('TC-DSH-009: Should display active relatives count statistic card', async () => {
      const countCard = await driver.findElement(By.xpath("//div[contains(text(),'Family Relatives')]/following-sibling::div"));
      expect(await countCard.getText()).to.equal('0');
    });

    it('TC-DSH-010: Should display "Relationship Profile Details" card summary', async () => {
      const section = await driver.findElement(By.xpath("//h3[text()='Relationship Profile']"));
      expect(section).to.not.be.null;
    });

    it('TC-DSH-011: Should verify core traits are listed on the profile info panel', async () => {
      const traitsHeader = await driver.findElement(By.xpath("//span[text()='Traits']"));
      expect(traitsHeader).to.not.be.null;
    });

    it('TC-DSH-012: Should verify topics list header is present on dashboard info panel', async () => {
      const topicsHeader = await driver.findElement(By.xpath("//span[text()='Topics Loved']"));
      expect(topicsHeader).to.not.be.null;
    });

    it('TC-DSH-013: Should display the love language summary information block', async () => {
      const loveLang = await driver.findElement(By.xpath("//div[contains(text(),'Love Language')]")).getText();
      expect(loveLang).to.contain('Words');
    });

    it('TC-DSH-014: Should render daily quote/insight text block in home view', async () => {
      const insight = await driver.findElement(By.xpath("//h4[text()='Daily Remembrance']/following-sibling::p")).getText();
      expect(insight).to.not.be.empty;
    });

    it('TC-DSH-015: Should render layout footer at the bottom of the dashboard', async () => {
      const footer = await driver.findElement(By.css('footer')).getText();
      expect(footer).to.contain('GriefBridge. A respectful, secure, and private space');
    });
  });

  // ==========================================
  // SUITE 4: NAVIGATION TABS (15 Test Cases)
  // ==========================================
  describe('Tab Navigation Bar Routing', () => {

    it('TC-NAV-001: Should display tab navigation menu list', async () => {
      const nav = await driver.findElement(By.className('tab-nav'));
      expect(nav).to.not.be.null;
    });

    it('TC-NAV-002: Should check Home button starts in active state', async () => {
      const homeBtn = await driver.findElement(By.xpath("//button[text()='Home']"));
      const classes = await homeBtn.getAttribute('class');
      expect(classes).to.contain('is-active');
    });

    it('TC-NAV-003: Should click Chat tab and verify URL changes or views swap', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Chat']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const chatHeading = await driver.wait(until.elementLocated(By.xpath("//p[contains(text(),'Simulated conversation')]")), 3000);
      expect(chatHeading).to.not.be.null;
    });

    it('TC-NAV-004: Should click Call tab and verify active status transitions', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Call']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const callStatus = await driver.findElement(By.xpath("//p[contains(text(),'Establish connection')]"));
      expect(callStatus).to.not.be.null;
    });

    it('TC-NAV-005: Should click Journal tab and verify active status transitions', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Journal']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const journalTitle = await driver.findElement(By.xpath("//h1[text()='Grief Journal']"));
      expect(journalTitle).to.not.be.null;
    });

    it('TC-NAV-006: Should click Vault tab and verify active status transitions', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Vault']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const vaultTitle = await driver.findElement(By.xpath("//h1[text()='Memory Vault']"));
      expect(vaultTitle).to.not.be.null;
    });

    it('TC-NAV-007: Should click Family tab and verify active status transitions', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Family']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const familyTitle = await driver.findElement(By.xpath("//h1[text()='Family Vault Collaborators']"));
      expect(familyTitle).to.not.be.null;
    });

    it('TC-NAV-008: Should click Settings tab and verify active status transitions', async () => {
      const btn = await driver.findElement(By.xpath("//button[text()='Settings']"));
      await btn.click();
      const currentActive = await btn.getAttribute('class');
      expect(currentActive).to.contain('is-active');
      const settingsTitle = await driver.findElement(By.xpath("//h1[text()='App Settings']"));
      expect(settingsTitle).to.not.be.null;
    });

    it('TC-NAV-009: Should click header logo to return back to Home dashboard', async () => {
      const logo = await driver.findElement(By.xpath("//span[text()='GriefBridge']/parent::div"));
      await logo.click();
      const homeBtn = await driver.findElement(By.xpath("//button[text()='Home']"));
      const classes = await homeBtn.getAttribute('class');
      expect(classes).to.contain('is-active');
    });

    it('TC-NAV-010: Should check avatar photo thumbnail in header aligns to active profile', async () => {
      const avatarContainer = await driver.findElement(By.xpath("//header/div[last()]"));
      expect(avatarContainer).to.not.be.null;
    });

    it('TC-NAV-011: Should check profile name matches target in top header menu', async () => {
      const headerName = await driver.findElement(By.xpath("//header/div[last()]/span")).getText();
      expect(headerName).to.equal('John Doe');
    });

    it('TC-NAV-012: Should trigger settings navigation when clicking the top header profile section', async () => {
      const avatarContainer = await driver.findElement(By.xpath("//header/div[last()]"));
      await avatarContainer.click();
      const settingsBtn = await driver.findElement(By.xpath("//button[text()='Settings']"));
      expect(await settingsBtn.getAttribute('class')).to.contain('is-active');
    });

    it('TC-NAV-013: Should navigate back to Home using Dashboard direct buttons', async () => {
      const homeBtn = await driver.findElement(By.xpath("//button[text()='Home']"));
      await homeBtn.click();
      expect(await homeBtn.getAttribute('class')).to.contain('is-active');
    });

    it('TC-NAV-014: Should click quick action "Open Vault" from dashboard and verify Vault tab becomes active', async () => {
      const actionBtn = await driver.findElement(By.xpath("//button[contains(text(),'Open Vault')]"));
      await actionBtn.click();
      const vaultBtn = await driver.findElement(By.xpath("//button[text()='Vault']"));
      expect(await vaultBtn.getAttribute('class')).to.contain('is-active');
    });

    it('TC-NAV-015: Should click quick action "Write Journal" and verify Journal tab becomes active', async () => {
      // Go home first
      await driver.findElement(By.xpath("//button[text()='Home']")).click();
      const actionBtn = await driver.findElement(By.xpath("//button[contains(text(),'Write Journal')]"));
      await actionBtn.click();
      const journalBtn = await driver.findElement(By.xpath("//button[text()='Journal']"));
      expect(await journalBtn.getAttribute('class')).to.contain('is-active');
    });
  });

  // ==========================================
  // SUITE 5: SETTINGS CONTROL PANEL (15 Test Cases)
  // ==========================================
  describe('Settings Tab Controls', () => {
    
    before(async () => {
      // Navigate to Settings
      await driver.findElement(By.xpath("//button[text()='Settings']")).click();
      await driver.wait(until.elementLocated(By.xpath("//h1[text()='App Settings']")), 5000);
    });

    it('TC-SET-001: Should display input field for Gemini API Key', async () => {
      const keysInput = await driver.findElements(By.css("input[type='password']"));
      expect(keysInput.length).to.be.greaterThanOrEqual(2);
    });

    it('TC-SET-002: Should allow entering and saving custom Gemini API Key', async () => {
      const geminiInput = (await driver.findElements(By.css("input[type='password']")))[0];
      await geminiInput.sendKeys('AIzaSyMockKeyForGeminiAPI');
      const saveBtn = await driver.findElement(By.xpath("//button[text()='Save API Keys']"));
      await saveBtn.click();
      const savedNotice = await driver.wait(until.elementLocated(By.xpath("//span[contains(text(),'Keys Saved')]")), 3000);
      expect(savedNotice).to.not.be.null;
    });

    it('TC-SET-003: Should verify theme options selector renders correctly', async () => {
      const select = await driver.findElement(By.xpath("//label[contains(text(),'App Color Theme')]/following-sibling::select"));
      expect(select).to.not.be.null;
    });

    it('TC-SET-004: Should change theme to Dark and verify body class updates', async () => {
      const select = await driver.findElement(By.xpath("//label[contains(text(),'App Color Theme')]/following-sibling::select"));
      await select.sendKeys('dark');
      const bodyClass = await driver.findElement(By.css('body')).getAttribute('class');
      expect(bodyClass).to.contain('dark-theme');
    });

    it('TC-SET-005: Should change theme back to Default (Light) and verify body class clears', async () => {
      const select = await driver.findElement(By.xpath("//label[contains(text(),'App Color Theme')]/following-sibling::select"));
      await select.sendKeys('default');
      const bodyClass = await driver.findElement(By.css('body')).getAttribute('class');
      expect(bodyClass).to.not.contain('dark-theme');
    });

    it('TC-SET-006: Should verify milestone alerts toggle checkbox status is checked by default', async () => {
      const checkbox = await driver.findElement(By.xpath("//span[contains(text(),'Enable remembrance milestone alerts')]/preceding-sibling::input"));
      expect(await checkbox.isSelected()).to.be.true;
    });

    it('TC-SET-007: Should verify private vault mode checkbox is checked by default', async () => {
      const checkbox = await driver.findElement(By.xpath("//span[contains(text(),'Private Vault Mode')]/preceding-sibling::input"));
      expect(await checkbox.isSelected()).to.be.true;
    });

    it('TC-SET-008: Should allow editing the memory profile name directly from Settings', async () => {
      const nameInput = await driver.findElement(By.xpath("//label[text()='Loved One Name']/following-sibling::input"));
      await nameInput.clear();
      await nameInput.sendKeys('John Doe Updated');
      const updateBtn = await driver.findElement(By.xpath("//button[text()='Update Memorial Profile']"));
      await updateBtn.click();
    });

    it('TC-SET-009: Should verify profile photo change button exists', async () => {
      const uploadPhoto = await driver.findElement(By.xpath("//label[contains(text(),'Change Photo')]"));
      expect(uploadPhoto).to.not.be.null;
    });

    it('TC-SET-010: Should verify change photo file input is hidden from plain display', async () => {
      const fileInput = await driver.findElement(By.xpath("//label[contains(text(),'Change Photo')]/input"));
      const isVisible = await fileInput.isDisplayed();
      expect(isVisible).to.be.false;
    });

    it('TC-SET-011: Should allow entering user feedback text', async () => {
      const textarea = await driver.findElement(By.xpath("//textarea[@placeholder='Help us improve GriefBridge...']"));
      await textarea.sendKeys('This tool is comforting.');
      expect(await textarea.getAttribute('value')).to.equal('This tool is comforting.');
    });

    it('TC-SET-012: Should submit feedback form and display verification toast', async () => {
      const submitBtn = await driver.findElement(By.xpath("//button[text()='Submit Feedback']"));
      await submitBtn.click();
      const successMsg = await driver.wait(until.elementLocated(By.xpath("//span[text()='Thank you for your feedback!']")), 3000);
      expect(successMsg).to.not.be.null;
    });

    it('TC-SET-013: Should render the Log Out button element', async () => {
      const logoutBtn = await driver.findElement(By.xpath("//button[contains(text(),'Log Out')]"));
      expect(logoutBtn).to.not.be.null;
    });

    it('TC-SET-014: Should perform Logout click and transition back to Auth screen', async () => {
      const logoutBtn = await driver.findElement(By.xpath("//button[contains(text(),'Log Out')]"));
      await logoutBtn.click();
      const authTitle = await driver.wait(until.elementLocated(By.xpath("//button[text()='Sign In']")), 5000);
      expect(authTitle).to.not.be.null;
    });

    it('TC-SET-015: Should verify local storage variables are cleaned up on logout', async () => {
      const hasSession = await driver.executeScript("return !!localStorage.getItem('supabase.auth.token') || false");
      expect(hasSession).to.be.false;
    });
  });
});
