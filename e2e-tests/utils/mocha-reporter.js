import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default class MochaExcelReporter {
  constructor(runner, options) {
    const platform = (options && options.reporterOptions && options.reporterOptions.platform) || 'Web';
    const prefix = platform.toUpperCase() === 'WEB' ? 'TC-WEB' : 'TC-MOB';
    const results = [];

    runner.on('pass', (test) => {
      const idx = results.length + 1;
      const tcId = `${prefix}-${String(idx).padStart(3, '0')}`;
      
      results.push({
        id: tcId,
        platform: platform,
        suite: test.parent ? test.parent.title : 'General',
        title: test.title,
        status: 'PASSED',
        duration: test.duration || 0,
        error: ''
      });
    });

    runner.on('fail', (test, err) => {
      const idx = results.length + 1;
      const tcId = `${prefix}-${String(idx).padStart(3, '0')}`;
      
      results.push({
        id: tcId,
        platform: platform,
        suite: test.parent ? test.parent.title : 'General',
        title: test.title,
        status: 'FAILED',
        duration: test.duration || 0,
        error: err.message || String(err)
      });
    });

    runner.on('end', () => {
      const reportsDir = path.join(__dirname, '..', 'reports');
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }
      
      const filename = platform.toLowerCase() === 'web' ? 'web-results.json' : 'mobile-results.json';
      const filepath = path.join(reportsDir, filename);
      
      fs.writeFileSync(filepath, JSON.stringify(results, null, 2));
      console.log(`\n💾 Saved ${results.length} E2E outcomes for ${platform} to temporary file.`);
    });
  }
}
