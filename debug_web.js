const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    for (let i = 0; i < msg.args().length; ++i)
      console.log(`${i}: ${msg.args()[i]}`);
  });
  
  page.on('pageerror', error => {
    console.log('PAGE_ERROR:', error.message);
  });
  
  page.on('response', response => {
    if (response.status() >= 400) {
      console.log('RESPONSE_ERROR:', response.url(), response.status());
    }
  });

  await page.goto('http://localhost:8081', { waitUntil: 'networkidle0' });
  
  setTimeout(async () => {
    await browser.close();
  }, 2000);
})();
