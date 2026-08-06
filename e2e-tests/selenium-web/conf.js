import { Builder } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

export async function createDriver() {
  const options = new chrome.Options();
  
  // Set up chromium options for running headlessly and stably in sandbox/container environments
  options.addArguments('--headless=new');
  options.addArguments('--no-sandbox');
  options.addArguments('--disable-dev-shm-usage');
  options.addArguments('--disable-gpu');
  options.addArguments('--window-size=1280,800');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  // Set standard timeouts
  await driver.manage().setTimeouts({ implicit: 10000, pageLoad: 30000 });
  
  return driver;
}
