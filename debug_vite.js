const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    for (let i = 0; i < msg.args().length; ++i)
      console.log(`VITE CONSOLE ${i}: ${msg.args()[i]}`);
  });
  
  page.on('pageerror', error => {
    console.log('VITE PAGE_ERROR:', error.message);
  });
  
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 5000 });
  } catch (e) {
    console.log('VITE GOTO ERROR:', e.message);
  }
  
  setTimeout(async () => {
    await browser.close();
  }, 2000);
})();
