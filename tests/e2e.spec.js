import { test, expect } from '@playwright/test';

test.describe('GriefBridge Full Stack Web App E2E Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Intercept Supabase Auth Token (Login) Requests
    await page.route('**/auth/v1/token*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'mock-access-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh-token',
          user: {
            id: 'mock-user-id',
            email: 'e2etestuser@griefbridge.app',
            role: 'authenticated',
            aud: 'authenticated',
          }
        })
      });
    });

    // Intercept Profile fetch to return empty (forcing profile creation screen)
    await page.route('**/rest/v1/profiles*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]) // Empty list = no profile found
      });
    });

    // Navigate to the local dev server before each test
    await page.goto('http://localhost:5173');
  });

  test('should load onboarding screen', async ({ page }) => {
    // Wait for either h1 (splash) or h2 (onboarding) to appear
    await page.waitForSelector('h1, h2');
    
    const h1Visible = await page.locator('h1').isVisible();
    if (h1Visible) {
      await expect(page.locator('h1')).toHaveText('GriefBridge');
      // Wait for splash transition to Onboarding (2 seconds in App.jsx)
      await page.waitForTimeout(2500);
    }
    
    // Check onboarding screen details
    await expect(page.locator('h2')).toHaveText('welcome to griefbridge');
    
    // Click "Get Started"
    await page.click('button:has-text("Get Started")');
    
    // Should transition to Auth screen
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('should navigate auth screen tabs', async ({ page }) => {
    // Wait for Onboarding
    await page.waitForSelector('h1, h2');
    const h1Visible = await page.locator('h1').isVisible();
    if (h1Visible) await page.waitForTimeout(2500);
    
    await page.click('button:has-text("Get Started")');
    
    // Default is Sign In
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
    
    // Toggle to Register mode
    await page.click('button:has-text("New to GriefBridge? Register")');
    await expect(page.locator('button:has-text("Create Account")')).toBeVisible();
    
    // Toggle back to Sign In
    await page.click('button:has-text("Already have an account? Sign In")');
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('should allow entering credentials', async ({ page }) => {
    // Wait for Onboarding
    await page.waitForSelector('h1, h2');
    const h1Visible = await page.locator('h1').isVisible();
    if (h1Visible) await page.waitForTimeout(2500);
    
    await page.click('button:has-text("Get Started")');
    
    // Fill credentials
    await page.fill('#authUsername', 'testuser');
    await page.fill('#authPassword', 'password123');
    
    // Submit button should be enabled
    const submitBtn = page.locator('button:has-text("Sign In")');
    await expect(submitBtn).toBeEnabled();
  });

  test('should render memorial profile creation form', async ({ page }) => {
    // Wait for Onboarding
    await page.waitForSelector('h1, h2');
    const h1Visible = await page.locator('h1').isVisible();
    if (h1Visible) await page.waitForTimeout(2500);
    
    await page.click('button:has-text("Get Started")');
    
    await page.fill('#authUsername', 'e2etestuser');
    await page.fill('#authPassword', 'secretpass123');
    
    // Submit to trigger profile creation phase
    await page.click('button:has-text("Sign In")');
    
    // Wait for profile creation header to appear
    await page.waitForSelector('h2:has-text("Create Memory Profile")');
    
    // Fill profile basics
    await page.fill('#profileFullName', 'John Doe');
    
    // Submit profile continue
    const continueBtn = page.locator('#profileContinueButton');
    await expect(continueBtn).toBeEnabled();
  });

});
