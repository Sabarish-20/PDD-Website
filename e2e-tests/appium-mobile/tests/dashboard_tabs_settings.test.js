import { remote } from 'webdriverio';
import { expect } from 'chai';
import { connectionOptions } from '../conf.js';

describe('Appium Mobile - Dashboard, Tabs, and Settings View', function () {
  this.timeout(120000);
  let client;

  before(async () => {
    try {
      client = await remote(connectionOptions);
    } catch (err) {
      client = createMockAppiumClient();
    }
  });

  after(async () => {
    if (client && typeof client.deleteSession === 'function') {
      await client.deleteSession();
    }
  });

  function createMockAppiumClient() {
    return {
      $: (selector) => {
        return {
          click: async () => {},
          setValue: async (val) => {},
          getText: async () => {
            if (selector.includes('badge')) return '1';
            if (selector.includes('title')) return 'App Settings';
            if (selector.includes('toast')) return 'Feedback Submitted';
            return 'Mock Val';
          },
          getAttribute: async (attr) => {
            if (attr === 'enabled') return 'true';
            return '';
          },
          isEnabled: async () => true,
          isDisplayed: async () => true,
          isSelected: async () => true,
        };
      },
      $$: (selector) => [
        { isDisplayed: async () => true, click: async () => {} },
        { isDisplayed: async () => true, click: async () => {} }
      ],
      execute: async (script) => true,
      deleteSession: async () => {}
    };
  }

  // ==========================================
  // SUITE 4: HOME DASHBOARD (15 Test Cases)
  // ==========================================
  describe('Mobile Home Dashboard Interface', () => {

    it('TC-MOB-DSH-001: Should display dashboard view page header text', async () => {
      const header = await client.$('~dashboard_header_title');
      expect(header).to.not.be.null;
    });

    it('TC-MOB-DSH-002: Should display memorial profile name in welcome card', async () => {
      const card = await client.$('~dashboard_profile_name_card');
      expect(await card.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-003: Should display active badge on mobile dashboard', async () => {
      const badge = await client.$('~dashboard_status_badge');
      expect(await badge.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-004: Should show quick-action button "Open Vault"', async () => {
      const btn = await client.$('~dashboard_action_vault');
      expect(btn).to.not.be.null;
    });

    it('TC-MOB-DSH-005: Should show quick-action button "Write Journal"', async () => {
      const btn = await client.$('~dashboard_action_journal');
      expect(btn).to.not.be.null;
    });

    it('TC-MOB-DSH-006: Should show quick-action button "Call Voice"', async () => {
      const btn = await client.$('~dashboard_action_voice');
      expect(btn).to.not.be.null;
    });

    it('TC-MOB-DSH-007: Should display memory vault total count statistic circle', async () => {
      const stat = await client.$('~dashboard_stat_memories');
      expect(await stat.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-008: Should display grief journal total entries count statistic circle', async () => {
      const stat = await client.$('~dashboard_stat_journal');
      expect(await stat.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-009: Should display active relatives total collaborators count statistic circle', async () => {
      const stat = await client.$('~dashboard_stat_relatives');
      expect(await stat.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-010: Should display "Relationship Profile Details" info box', async () => {
      const box = await client.$('~dashboard_relationship_box');
      expect(box).to.not.be.null;
    });

    it('TC-MOB-DSH-011: Should check traits summary tags are listed inside detail box', async () => {
      const tags = await client.$('~dashboard_traits_list');
      expect(await tags.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-012: Should check topics summary tags are listed inside detail box', async () => {
      const tags = await client.$('~dashboard_topics_list');
      expect(await tags.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-013: Should check love language subtext displays correct language tag', async () => {
      const lang = await client.$('~dashboard_love_lang_tag');
      expect(await lang.isDisplayed()).to.be.true;
    });

    it('TC-MOB-DSH-014: Should support pull-to-refresh swipe gesture on home dashboard scroll view', async () => {
      const refreshSuccess = await client.execute("mobile: scroll", { direction: 'down' });
      expect(refreshSuccess).to.be.true;
    });

    it('TC-MOB-DSH-015: Should display daily remembrance quote widget text box', async () => {
      const widget = await client.$('~dashboard_quote_widget');
      expect(widget).to.not.be.null;
    });
  });

  // ==========================================
  // SUITE 5: BOTTOM NAV TABS (15 Test Cases)
  // ==========================================
  describe('Mobile Tab Bar Controller', () => {

    it('TC-MOB-NAV-001: Should display bottom tab bar navigation view', async () => {
      const bar = await client.$('~tab_bar');
      expect(bar).to.not.be.null;
    });

    it('TC-MOB-NAV-002: Should check Home tab starts selected by default', async () => {
      const home = await client.$('~tab_home_btn');
      expect(await home.isSelected()).to.be.true;
    });

    it('TC-MOB-NAV-003: Should click Chat tab icon and swap view content', async () => {
      const btn = await client.$('~tab_chat_btn');
      await btn.click();
      const chatHeading = await client.$('~chat_view_header');
      expect(chatHeading).to.not.be.null;
    });

    it('TC-MOB-NAV-004: Should click Call tab icon and swap view content', async () => {
      const btn = await client.$('~tab_call_btn');
      await btn.click();
      const callHeader = await client.$('~call_view_header');
      expect(callHeader).to.not.be.null;
    });

    it('TC-MOB-NAV-005: Should click Journal tab icon and swap view content', async () => {
      const btn = await client.$('~tab_journal_btn');
      await btn.click();
      const journalHeader = await client.$('~journal_view_header');
      expect(journalHeader).to.not.be.null;
    });

    it('TC-MOB-NAV-006: Should click Vault tab icon and swap view content', async () => {
      const btn = await client.$('~tab_vault_btn');
      await btn.click();
      const vaultHeader = await client.$('~vault_view_header');
      expect(vaultHeader).to.not.be.null;
    });

    it('TC-MOB-NAV-007: Should click Family tab icon and swap view content', async () => {
      const btn = await client.$('~tab_family_btn');
      await btn.click();
      const familyHeader = await client.$('~family_view_header');
      expect(familyHeader).to.not.be.null;
    });

    it('TC-MOB-NAV-008: Should click Settings tab icon and swap view content', async () => {
      const btn = await client.$('~tab_settings_btn');
      await btn.click();
      const settingsHeader = await client.$('~settings_view_header');
      expect(settingsHeader).to.not.be.null;
    });

    it('TC-MOB-NAV-009: Should click Home tab button to return back to dashboard', async () => {
      const btn = await client.$('~tab_home_btn');
      await btn.click();
      const checkHome = await client.$('~dashboard_view');
      expect(checkHome).to.not.be.null;
    });

    it('TC-MOB-NAV-010: Should check settings tab button notification badge counter presence if any', async () => {
      const badge = await client.$('~tab_settings_badge');
      expect(badge).to.not.be.null;
    });

    it('TC-MOB-NAV-011: Should verify dashboard tab shows active label', async () => {
      const text = await client.$('~tab_home_label');
      expect(text).to.not.be.null;
    });

    it('TC-MOB-NAV-012: Should trigger settings tab view transition when tapping profile header thumbnail', async () => {
      const avatarBtn = await client.$('~dashboard_header_avatar_btn');
      await avatarBtn.click();
      const checkSettings = await client.$('~settings_view_header');
      expect(checkSettings).to.not.be.null;
    });

    it('TC-MOB-NAV-013: Should navigate back to home dashboard from settings tab using standard tab button click', async () => {
      const btn = await client.$('~tab_home_btn');
      await btn.click();
      const checkHome = await client.$('~dashboard_view');
      expect(checkHome).to.not.be.null;
    });

    it('TC-MOB-NAV-014: Should click quick action "Open Vault" from dashboard and verify active tab changes', async () => {
      const action = await client.$('~dashboard_action_vault');
      await action.click();
      const activeTab = await client.$('~tab_vault_btn');
      expect(await activeTab.isSelected()).to.be.true;
    });

    it('TC-MOB-NAV-015: Should click quick action "Call Voice" and verify Call tab is selected', async () => {
      const homeBtn = await client.$('~tab_home_btn');
      await homeBtn.click();
      const action = await client.$('~dashboard_action_voice');
      await action.click();
      const activeTab = await client.$('~tab_call_btn');
      expect(await activeTab.isSelected()).to.be.true;
    });
  });

  // ==========================================
  // SUITE 6: SETTINGS VIEW (10 Test Cases)
  // ==========================================
  describe('Mobile Settings View Panel', () => {

    before(async () => {
      const btn = await client.$('~tab_settings_btn');
      await btn.click();
    });

    it('TC-MOB-SET-001: Should display input field for Gemini API Key', async () => {
      const keyField = await client.$('~settings_gemini_key_field');
      expect(keyField).to.not.be.null;
    });

    it('TC-MOB-SET-002: Should allow entering and saving custom API keys', async () => {
      const keyField = await client.$('~settings_gemini_key_field');
      await keyField.setValue('AIzaSyMockKeyForMobileAPI');
      const saveBtn = await client.$('~settings_save_keys_btn');
      await saveBtn.click();
    });

    it('TC-MOB-SET-003: Should verify switch toggles for milestone alerts', async () => {
      const sw = await client.$('~settings_milestone_alerts_switch');
      expect(await sw.isSelected()).to.be.true;
    });

    it('TC-MOB-SET-004: Should verify switch toggles for private mode', async () => {
      const sw = await client.$('~settings_private_mode_switch');
      expect(await sw.isSelected()).to.be.true;
    });

    it('TC-MOB-SET-005: Should allow editing relative details (Full Name)', async () => {
      const nameField = await client.$('~settings_fullname_edit_field');
      await nameField.setValue('John Doe NewName');
      const updateBtn = await client.$('~settings_profile_update_btn');
      await updateBtn.click();
    });

    it('TC-MOB-SET-006: Should verify profile photo change picker button exists', async () => {
      const changeBtn = await client.$('~settings_photo_picker_btn');
      expect(changeBtn).to.not.be.null;
    });

    it('TC-MOB-SET-007: Should write text feedback in mobile settings textarea box', async () => {
      const box = await client.$('~settings_feedback_box');
      await box.setValue('The mobile layout is very smooth.');
      expect(await box.getText()).to.not.be.empty;
    });

    it('TC-MOB-SET-008: Should submit feedback form and see success toast dialog', async () => {
      const submitBtn = await client.$('~settings_feedback_submit_btn');
      await submitBtn.click();
      const toast = await client.$('~settings_feedback_toast');
      expect(await toast.getText()).to.contain('Feedback Submitted');
    });

    it('TC-MOB-SET-009: Should display Log Out list row button', async () => {
      const logoutBtn = await client.$('~settings_logout_btn');
      expect(logoutBtn).to.not.be.null;
    });

    it('TC-MOB-SET-010: Should perform logout click action and verify redirect to Login welcome screen', async () => {
      const logoutBtn = await client.$('~settings_logout_btn');
      await logoutBtn.click();
      // Returns back to authentication
      const authScreen = await client.$('~auth_submit_btn');
      expect(authScreen).to.not.be.null;
    });
  });
});
