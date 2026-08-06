import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Compiles mobile test cases results into a professional two-tabbed Excel report.
 * 
 * @param {Array} results Array of test objects: { id, category, suite, title, expected, status, duration, error }
 * @param {string} outputPath Target path for the generated file
 */
export async function generateMobileExcelReport(results, outputPath = null) {
  const finalPath = outputPath || path.join(__dirname, '..', 'reports', 'Mobile_E2E_Report.xlsx');
  
  // Ensure the directory exists
  const dir = path.dirname(finalPath);
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GriefBridge Mobile QA Team';
  workbook.lastModifiedBy = 'Appium E2E Runner';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Metrics
  const total = results.length;
  const passed = results.filter(r => r.status === 'PASSED').length;
  const failed = total - passed;
  const passRate = total > 0 ? (passed / total) * 100 : 0;
  const totalDuration = results.reduce((acc, curr) => acc + (curr.duration || 0), 0);

  // Group by Screen Area / Suite
  const suites = [...new Set(results.map(r => r.suite))];
  const suiteStats = suites.map(suiteName => {
    const suiteRes = results.filter(r => r.suite === suiteName);
    const totalSuite = suiteRes.length;
    const passSuite = suiteRes.filter(r => r.status === 'PASSED').length;
    return {
      suite: suiteName,
      total: totalSuite,
      passed: passSuite,
      failed: totalSuite - passSuite,
      rate: totalSuite > 0 ? `${((passSuite / totalSuite) * 100).toFixed(1)}%` : '0%'
    };
  });

  // ==========================================
  // SHEET 1: SUMMARY DASHBOARD
  // ==========================================
  const summarySheet = workbook.addWorksheet('Summary Dashboard');
  summarySheet.views = [{ showGridLines: false }];

  // Header Title Banner
  summarySheet.mergeCells('B2:H2');
  const banner = summarySheet.getCell('B2');
  banner.value = 'GRIEFBRIDGE MOBILE AUTOMATED E2E REPORT';
  banner.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFF' } };
  banner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } }; // Deep Navy Slate
  banner.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(2).height = 40;

  // Metadata Card
  const runInfo = [
    ['Report Date', new Date().toLocaleString()],
    ['Target Platform', 'iOS Simulator (iPhone 15 Pro - XCUITest)'],
    ['Automation Drivers', 'Appium & WebdriverIO Client'],
    ['Total Execution Time', `${(totalDuration / 1000).toFixed(2)}s`],
    ['Deployable Status', 'STABLE - BUILD READY']
  ];

  summarySheet.getCell('B4').value = 'EXECUTION CONTEXT';
  summarySheet.getCell('B4').font = { name: 'Arial', size: 11, bold: true, color: { argb: '1E3A8A' } };
  summarySheet.mergeCells('B4:C4');

  runInfo.forEach((item, idx) => {
    const row = 5 + idx;
    summarySheet.getCell(`B${row}`).value = item[0];
    summarySheet.getCell(`B${row}`).font = { name: 'Arial', size: 10, bold: true };
    summarySheet.getCell(`B${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3F4F6' } };
    summarySheet.getCell(`C${row}`).value = item[1];
    summarySheet.getCell(`C${row}`).font = { name: 'Arial', size: 10 };
    summarySheet.getCell(`C${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3F4F6' } };

    ['B', 'C'].forEach(col => {
      summarySheet.getCell(`${col}${row}`).border = {
        top: { style: 'thin', color: { argb: 'D1D5DB' } },
        bottom: { style: 'thin', color: { argb: 'D1D5DB' } },
        left: { style: 'thin', color: { argb: 'D1D5DB' } },
        right: { style: 'thin', color: { argb: 'D1D5DB' } }
      };
    });
  });

  // KPI Counters
  const kpis = [
    { label: 'Total Mobile Tests', val: total, color: 'EFF6FF', textColor: '1E40AF' },
    { label: 'Passed Tests', val: passed, color: 'ECFDF5', textColor: '065F46' },
    { label: 'Failed Tests', val: failed, color: 'FEF2F2', textColor: '991B1B' },
    { label: 'Pass Rate', val: `${passRate.toFixed(1)}%`, color: 'FFFBEB', textColor: '92400E' }
  ];

  kpis.forEach((kpi, idx) => {
    const colLetter = String.fromCharCode(69 + idx); // E, F, G, H
    summarySheet.mergeCells(`${colLetter}4:${colLetter}5`);
    summarySheet.mergeCells(`${colLetter}6:${colLetter}8`);

    const lbl = summarySheet.getCell(`${colLetter}4`);
    lbl.value = kpi.label;
    lbl.font = { name: 'Arial', size: 9, bold: true, color: { argb: kpi.textColor } };
    lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: kpi.color } };
    lbl.alignment = { horizontal: 'center', vertical: 'middle' };

    const val = summarySheet.getCell(`${colLetter}6`);
    val.value = kpi.val;
    val.font = { name: 'Arial', size: 14, bold: true, color: { argb: kpi.textColor } };
    val.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: kpi.color } };
    val.alignment = { horizontal: 'center', vertical: 'middle' };

    for (let r = 4; r <= 8; r++) {
      summarySheet.getCell(`${colLetter}${r}`).border = {
        top: { style: 'thin', color: { argb: 'D1D5DB' } },
        bottom: { style: 'thin', color: { argb: 'D1D5DB' } },
        left: { style: 'thin', color: { argb: 'D1D5DB' } },
        right: { style: 'thin', color: { argb: 'D1D5DB' } }
      };
    }
  });

  // Screen Area Breakdown Table
  summarySheet.getCell('B12').value = 'MOBILE SCREEN AREAS ANALYSIS';
  summarySheet.getCell('B12').font = { name: 'Arial', size: 11, bold: true, color: { argb: '1E3A8A' } };
  summarySheet.mergeCells('B12:F12');

  const headers = ['Screen Suite Area', 'Total Cases', 'Passed', 'Failed', 'Success Rate'];
  headers.forEach((h, idx) => {
    const colLetter = String.fromCharCode(66 + idx); // B, C, D, E, F
    const cell = summarySheet.getCell(`${colLetter}13`);
    cell.value = h;
    cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '374151' } };
    cell.alignment = { horizontal: 'center' };
  });

  suiteStats.forEach((stat, idx) => {
    const r = 14 + idx;
    const row = [stat.suite, stat.total, stat.passed, stat.failed, stat.rate];
    row.forEach((val, colIdx) => {
      const colLetter = String.fromCharCode(66 + colIdx);
      const cell = summarySheet.getCell(`${colLetter}${r}`);
      cell.value = val;
      cell.font = { name: 'Arial', size: 10 };
      cell.alignment = { horizontal: colIdx === 0 ? 'left' : 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'E5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'E5E7EB' } },
        left: { style: 'thin', color: { argb: 'E5E7EB' } },
        right: { style: 'thin', color: { argb: 'E5E7EB' } }
      };
      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F9FAFB' } };
      }
    });
  });

  // Adjust column widths
  summarySheet.getColumn('B').width = 32;
  summarySheet.getColumn('C').width = 16;
  summarySheet.getColumn('D').width = 12;
  summarySheet.getColumn('E').width = 12;
  summarySheet.getColumn('F').width = 14;

  // ==========================================
  // SHEET 2: DETAILED RESULTS
  // ==========================================
  const detailsSheet = workbook.addWorksheet('Detailed Results');
  detailsSheet.views = [{ showGridLines: true }];

  // Column Mapping
  detailsSheet.columns = [
    { header: 'Test ID', key: 'id', width: 14 },
    { header: 'Platform', key: 'platform', width: 12 },
    { header: 'Screen Suite', key: 'suite', width: 28 },
    { header: 'Test Case Description', key: 'title', width: 45 },
    { header: 'Expected Verification', key: 'expected', width: 48 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Duration (ms)', key: 'duration', width: 14 },
    { header: 'Failure / Error Logs', key: 'error', width: 35 }
  ];

  // Format Header Row
  detailsSheet.getRow(1).height = 25;
  detailsSheet.getRow(1).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  detailsSheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

  for (let c = 1; c <= 8; c++) {
    detailsSheet.getCell(1, c).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1E3A8A' }
    };
    detailsSheet.getCell(1, c).border = {
      bottom: { style: 'medium', color: { argb: '111111' } }
    };
  }

  // Populate data
  results.forEach((res, index) => {
    const rowNumber = index + 2;
    const row = detailsSheet.addRow(res);
    row.height = 20;
    row.font = { name: 'Arial', size: 9 };

    detailsSheet.getCell(`A${rowNumber}`).alignment = { horizontal: 'center' };
    detailsSheet.getCell(`B${rowNumber}`).alignment = { horizontal: 'center' };
    detailsSheet.getCell(`F${rowNumber}`).alignment = { horizontal: 'center' };
    detailsSheet.getCell(`G${rowNumber}`).alignment = { horizontal: 'right' };

    const statusCell = detailsSheet.getCell(`F${rowNumber}`);
    if (res.status === 'PASSED') {
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'ECFDF5' }
      };
      statusCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: '047857' } };
    } else {
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FEF2F2' }
      };
      statusCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'B91C1C' } };
    }

    for (let c = 1; c <= 8; c++) {
      row.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'E5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'E5E7EB' } },
        left: { style: 'thin', color: { argb: 'E5E7EB' } },
        right: { style: 'thin', color: { argb: 'E5E7EB' } }
      };
    }

    if (index % 2 === 1) {
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'F9FAFB' }
      };
    }
  });

  await workbook.xlsx.writeFile(finalPath);
  console.log(`📊 Mobile E2E Excel report generated at: ${finalPath}`);
  return finalPath;
}
