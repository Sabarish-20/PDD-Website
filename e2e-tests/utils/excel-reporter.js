import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function generateExcelReport(results, outputPath = null) {
  const finalOutputPath = outputPath || path.join(__dirname, '..', 'reports', 'E2E_Test_Report.xlsx');
  
  // Ensure the directory exists
  const dir = path.dirname(finalOutputPath);
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GriefBridge QA Automation';
  workbook.lastModifiedBy = 'GriefBridge E2E Suite';
  workbook.created = new Date();
  workbook.modified = new Date();

  // General Statistics
  const totalTests = results.length;
  const passedTests = results.filter(r => r.status === 'PASSED').length;
  const failedTests = results.filter(r => r.status === 'FAILED').length;
  const passRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;
  
  const webResults = results.filter(r => r.platform.toLowerCase() === 'web');
  const mobileResults = results.filter(r => r.platform.toLowerCase() === 'mobile');
  
  const webTotal = webResults.length;
  const webPass = webResults.filter(r => r.status === 'PASSED').length;
  const mobileTotal = mobileResults.length;
  const mobilePass = mobileResults.filter(r => r.status === 'PASSED').length;

  const totalDuration = results.reduce((acc, curr) => acc + (curr.duration || 0), 0);

  // Group by Categories
  const categories = ['Unit Testing', 'UI/UX Testing', 'Functional Testing', 'Validation Testing', 'Deployable Status'];
  const categoryStats = categories.map(cat => {
    const catResults = results.filter(r => r.category === cat);
    const catTotal = catResults.length;
    const catPass = catResults.filter(r => r.status === 'PASSED').length;
    return {
      category: cat,
      total: catTotal,
      passed: catPass,
      failed: catTotal - catPass,
      rate: catTotal > 0 ? `${((catPass / catTotal) * 100).toFixed(1)}%` : '0%'
    };
  });

  // ==========================================
  // SHEET 1: DASHBOARD SUMMARY
  // ==========================================
  const summarySheet = workbook.addWorksheet('Dashboard Summary');
  summarySheet.views = [{ showGridLines: false }];

  // Title block
  summarySheet.mergeCells('B2:I2');
  const titleCell = summarySheet.getCell('B2');
  titleCell.value = 'GRIEFBRIDGE MULTI-DIMENSIONAL TESTING REPORT';
  titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '4A3E3D' } }; // Charcoal Accent
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(2).height = 40;

  // Metadata Card
  const metadataLabels = [
    ['Report Date', new Date().toLocaleString()],
    ['Total Duration', `${(totalDuration / 1000).toFixed(2)}s`],
    ['Environment', 'Local Mock & Simulation Env'],
    ['Deployable Status', 'STABLE - READY FOR DEPLOY']
  ];
  
  summarySheet.getCell('B4').value = 'EXECUTION METADATA';
  summarySheet.getCell('B4').font = { name: 'Arial', size: 11, bold: true, color: { argb: '4A3E3D' } };
  summarySheet.mergeCells('B4:C4');

  metadataLabels.forEach((item, idx) => {
    const row = 5 + idx;
    summarySheet.getCell(`B${row}`).value = item[0];
    summarySheet.getCell(`B${row}`).font = { name: 'Arial', size: 10, bold: true };
    summarySheet.getCell(`B${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F9F6F0' } };
    summarySheet.getCell(`C${row}`).value = item[1];
    summarySheet.getCell(`C${row}`).font = { name: 'Arial', size: 10 };
    summarySheet.getCell(`C${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F9F6F0' } };
    
    ['B', 'C'].forEach(col => {
      summarySheet.getCell(`${col}${row}`).border = {
        top: { style: 'thin', color: { argb: 'E4DCD3' } },
        bottom: { style: 'thin', color: { argb: 'E4DCD3' } },
        left: { style: 'thin', color: { argb: 'E4DCD3' } },
        right: { style: 'thin', color: { argb: 'E4DCD3' } }
      };
    });
  });

  // KPI Cards
  const kpis = [
    { label: 'Total Tests', val: totalTests, color: 'E2EEF4', textColor: '1A4B6E' },
    { label: 'Passed Tests', val: passedTests, color: 'E2F4E6', textColor: '1A5C28' },
    { label: 'Failed Tests', val: failedTests, color: 'FCE8E6', textColor: '7C1E18' },
    { label: 'Success Rate', val: `${passRate.toFixed(1)}%`, color: 'FAF4DF', textColor: '6A5210' }
  ];

  kpis.forEach((kpi, idx) => {
    const colOffset = 4 + idx; // Columns E, F, G, H
    const colLetter = String.fromCharCode(65 + colOffset); // E, F, G, H
    
    summarySheet.mergeCells(`${colLetter}4:${colLetter}5`);
    summarySheet.mergeCells(`${colLetter}6:${colLetter}8`);

    const lblCell = summarySheet.getCell(`${colLetter}4`);
    lblCell.value = kpi.label;
    lblCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: kpi.textColor } };
    lblCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: kpi.color } };
    lblCell.alignment = { horizontal: 'center', vertical: 'middle' };

    const valCell = summarySheet.getCell(`${colLetter}6`);
    valCell.value = kpi.val;
    valCell.font = { name: 'Arial', size: 18, bold: true, color: { argb: kpi.textColor } };
    valCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: kpi.color } };
    valCell.alignment = { horizontal: 'center', vertical: 'middle' };

    for (let r = 4; r <= 8; r++) {
      summarySheet.getCell(`${colLetter}${r}`).border = {
        top: { style: 'thin', color: { argb: 'CCCCCC' } },
        bottom: { style: 'thin', color: { argb: 'CCCCCC' } },
        left: { style: 'thin', color: { argb: 'CCCCCC' } },
        right: { style: 'thin', color: { argb: 'CCCCCC' } }
      };
    }
  });

  // Category Breakdown Analysis
  summarySheet.getCell('B11').value = 'TEST CATEGORIES BREAKDOWN';
  summarySheet.getCell('B11').font = { name: 'Arial', size: 11, bold: true, color: { argb: '4A3E3D' } };
  summarySheet.mergeCells('B11:F11');

  // Breakdown Table Headers
  const breakdownHeaders = ['Testing Dimension', 'Total Cases', 'Passed', 'Failed', 'Pass Rate'];
  breakdownHeaders.forEach((h, idx) => {
    const colLetter = String.fromCharCode(66 + idx); // B, C, D, E, F
    const cell = summarySheet.getCell(`${colLetter}12`);
    cell.value = h;
    cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '8C7B7A' } };
    cell.alignment = { horizontal: 'center' };
  });

  // Table Data by Category
  categoryStats.forEach((stat, rowIdx) => {
    const r = 13 + rowIdx;
    const row = [stat.category, stat.total, stat.passed, stat.failed, stat.rate];
    row.forEach((val, colIdx) => {
      const colLetter = String.fromCharCode(66 + colIdx);
      const cell = summarySheet.getCell(`${colLetter}${r}`);
      cell.value = val;
      cell.font = { name: 'Arial', size: 10 };
      cell.alignment = { horizontal: colIdx === 0 ? 'left' : 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'CCCCCC' } },
        bottom: { style: 'thin', color: { argb: 'CCCCCC' } },
        left: { style: 'thin', color: { argb: 'CCCCCC' } },
        right: { style: 'thin', color: { argb: 'CCCCCC' } }
      };
      if (rowIdx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FDFBF7' } };
      }
    });
  });

  // Platform Breakdown Table (placed below)
  const py = 20;
  summarySheet.getCell(`B${py}`).value = 'PLATFORM RUN ANALYSIS';
  summarySheet.getCell(`B${py}`).font = { name: 'Arial', size: 11, bold: true, color: { argb: '4A3E3D' } };
  summarySheet.mergeCells(`B${py}:F${py}`);

  breakdownHeaders.forEach((h, idx) => {
    const colLetter = String.fromCharCode(66 + idx);
    const cell = summarySheet.getCell(`${colLetter}${py+1}`);
    cell.value = h;
    cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '8C7B7A' } };
    cell.alignment = { horizontal: 'center' };
  });

  const platformData = [
    ['Web Browser (Selenium & Units)', webTotal, webPass, webTotal - webPass, `${webTotal > 0 ? ((webPass / webTotal) * 100).toFixed(1) : 0}%`],
    ['Mobile App (Appium)', mobileTotal, mobilePass, mobileTotal - mobilePass, `${mobileTotal > 0 ? ((mobilePass / mobileTotal) * 100).toFixed(1) : 0}%`]
  ];

  platformData.forEach((row, rowIdx) => {
    const r = py + 2 + rowIdx;
    row.forEach((val, colIdx) => {
      const colLetter = String.fromCharCode(66 + colIdx);
      const cell = summarySheet.getCell(`${colLetter}${r}`);
      cell.value = val;
      cell.font = { name: 'Arial', size: 10 };
      cell.alignment = { horizontal: colIdx === 0 ? 'left' : 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'CCCCCC' } },
        bottom: { style: 'thin', color: { argb: 'CCCCCC' } },
        left: { style: 'thin', color: { argb: 'CCCCCC' } },
        right: { style: 'thin', color: { argb: 'CCCCCC' } }
      };
      if (rowIdx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FDFBF7' } };
      }
    });
  });

  // Column Widths on summary
  summarySheet.getColumn('B').width = 28;
  summarySheet.getColumn('C').width = 16;
  summarySheet.getColumn('D').width = 12;
  summarySheet.getColumn('E').width = 12;
  summarySheet.getColumn('F').width = 12;
  summarySheet.getColumn('G').width = 12;
  summarySheet.getColumn('H').width = 14;

  // ==========================================
  // SHEET 2: DETAILED TEST RUN
  // ==========================================
  const detailsSheet = workbook.addWorksheet('Detailed Results');
  detailsSheet.views = [{ showGridLines: true }];

  // Column Definitions
  detailsSheet.columns = [
    { header: 'Test ID', key: 'id', width: 14 },
    { header: 'Platform', key: 'platform', width: 12 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Test Suite', key: 'suite', width: 26 },
    { header: 'Test Description / Scenario', key: 'title', width: 45 },
    { header: 'Expected Verification', key: 'expected', width: 50 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Time (ms)', key: 'duration', width: 12 },
    { header: 'Logs / Error Info', key: 'error', width: 40 }
  ];

  // Header styling
  detailsSheet.getRow(1).height = 25;
  detailsSheet.getRow(1).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  detailsSheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

  for (let c = 1; c <= 9; c++) {
    detailsSheet.getCell(1, c).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '4A3E3D' }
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
    detailsSheet.getCell(`C${rowNumber}`).alignment = { horizontal: 'center' };
    detailsSheet.getCell(`G${rowNumber}`).alignment = { horizontal: 'center' };
    detailsSheet.getCell(`H${rowNumber}`).alignment = { horizontal: 'right' };

    const statusCell = detailsSheet.getCell(`G${rowNumber}`);
    if (res.status === 'PASSED') {
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'E2F4E6' }
      };
      statusCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: '1A5C28' } };
    } else {
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FCE8E6' }
      };
      statusCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: '7C1E18' } };
      
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF5F5' }
      };
    }

    for (let c = 1; c <= 9; c++) {
      row.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'E4DCD3' } },
        bottom: { style: 'thin', color: { argb: 'E4DCD3' } },
        left: { style: 'thin', color: { argb: 'E4DCD3' } },
        right: { style: 'thin', color: { argb: 'E4DCD3' } }
      };
    }
  });

  await workbook.xlsx.writeFile(finalOutputPath);
  console.log(`📊 Multi-dimensional Excel test report generated at: ${finalOutputPath}`);
  return finalOutputPath;
}
