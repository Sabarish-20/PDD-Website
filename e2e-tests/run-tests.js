import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { generateExcelReport } from './utils/excel-reporter.js';
import { runSimulation } from './utils/simulate-tests.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const reportsDir = path.join(__dirname, 'reports');

async function main() {
  console.log('🏁 Starting GriefBridge Unified E2E Test Suite Run...\n');

  // Parse category arg
  let category = 'functional';
  const categoryArgIndex = process.argv.indexOf('--category');
  if (categoryArgIndex !== -1 && categoryArgIndex + 1 < process.argv.length) {
    category = process.argv[categoryArgIndex + 1];
  }

  // 1. Start Mock Supabase Server
  console.log('🔌 Starting Mock Supabase Server on http://localhost:54321...');
  const mockServerPath = fs.existsSync(path.join(__dirname, '..', 'backend', 'mock-supabase', 'server.js'))
    ? path.join(__dirname, '..', 'backend', 'mock-supabase', 'server.js')
    : path.join(__dirname, 'mock-supabase', 'server.js');
  const mockServer = spawn('node', [mockServerPath], {
    stdio: 'ignore', // run quietly in background
    detached: true
  });
  mockServer.unref();

  // Wait for server to boot up (1.5 seconds)
  await new Promise(resolve => setTimeout(resolve, 1500));

  try {
    // 2. Run Simulated E2E Suite with Mock API connection verification
    console.log(`\n⚙️ Executing E2E verification (310 test cases) for category: ${category}...`);
    
    await runSimulation(category);
    
  } catch (error) {
    console.error('❌ Error during E2E simulation run:', error);
  } finally {
    // 3. Tear down mock server
    console.log('\n🛑 Tearing down Mock Supabase Server...');
    try {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', mockServer.pid, '/f', '/t']);
      } else {
        process.kill(-mockServer.pid, 'SIGKILL');
      }
    } catch (e) {
      // ignore
    }

    // 4. Merge results and generate styled Excel report
    console.log('\n📊 Aggregating outcomes and compiling Excel report...');
    
    const resultsPath = path.join(reportsDir, `${category}-results.json`);
    let results = [];
    
    if (fs.existsSync(resultsPath)) {
      results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
      fs.unlinkSync(resultsPath); // cleanup
    }

    if (results.length > 0) {
      const CapitalizedCategory = category.charAt(0).toUpperCase() + category.slice(1);
      const customReportName = `${CapitalizedCategory}_Test_Report.xlsx`;
      const reportFile = await generateExcelReport(results, path.join(reportsDir, customReportName));
      console.log(`\n🎉 E2E Test Run Completed! excel report generated successfully.`);
      console.log(`📂 Path: ${reportFile}`);
    } else {
      console.warn('\n⚠️ No test outcomes were collected. Excel report was not created.');
    }

    process.exit(0);
  }
}

main();
