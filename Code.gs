
/**
 * InvenGo Dashboard Backend - Unified Google Apps Script
 */

const SPREADSHEET_ID = "1iWtxNmi3ma2EuUyA45sSk64-DDP8mKLaYXHpPnUUiEI";

function getSS() {
  try {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (e) {
    return SpreadsheetApp.getActiveSpreadsheet();
  }
}

function doGet(e) {
  var action = e.parameter.action;
  try {
    switch (action) {
      case 'getData':
        return handleGetData(e);
      case 'getAreaData':
        return handleGetAreaData();
      case 'getUpsData':
        return handleGetUpsData();
      case 'getDropdownOptions':
        return getEquipmentOptionsFromColumn('K', 3);
      case 'getNpp11EquipmentOptions':
        return getEquipmentOptionsFromColumn('A', 3);
      case 'getEwtpEquipmentOptions':
        return getEquipmentOptionsFromColumn('P', 3);
      case 'getSupconEquipmentOptions':
        return getEquipmentOptionsFromColumn('F', 2);
      default:
        return createJsonResponse({ success: false, error: 'Unknown GET action: ' + action });
    }
  } catch (error) {
    return createJsonResponse({ success: false, error: error.toString() });
  }
}

function doPost(e) {
  var action = e.parameter.action;
  try {
    if (action === 'createPmAc450Entry') {
      return handleCreatePmAc450Entry(e);
    } else if (action === 'createPmUpsEntry') {
      return handleCreatePmUpsEntry(e);
    } else if (action === 'createStockEntry' || action === 'createNpp11CustomerEntry' || action === 'createSupconStockEntry') {
      return handleCreateFormEntry(e);
    }
    return createJsonResponse({ success: false, error: 'Unknown POST action' });
  } catch (error) {
    return createJsonResponse({ success: false, error: error.toString() });
  }
}

/**
 * ดึงข้อมูลหลักสำหรับตารางแสดงผล
 * ปรับปรุงให้ดึงข้อมูล A-HO (1-225) สำหรับ Equipment
 */
function handleGetData(e) {
  var ss = getSS();
  var type = e.parameter.type;
  var area = e.parameter.area;
  var sheetName = '';
  
  if (type === 'pm_ac450') {
    sheetName = 'PM AC450 Controller';
  } else if (type === 'pm_ups') {
    sheetName = 'PM UPS';
  } else if (type === 'equipment') {
    if (area === 'Pulp 2') sheetName = 'Pulp 2 Equipment';
    else if (area === 'NPP11') sheetName = 'NPP11 Equipment';
    else if (area === 'E/WTP') sheetName = 'E_WTP Equipment';
    else sheetName = 'Equipment';
  } else {
    // Logic สำหรับ Stock
    if (area === 'Pulp 2') sheetName = 'Pulp 2 Stock and Status';
    else if (area === 'NPP11') sheetName = 'NPP11 Stock and Status';
    else if (area === 'E/WTP') {
      sheetName = (type === 'stock_supcon') ? 'ETP2A Stock and Status' : 'EWTP Stock and Status';
    }
  }
  
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return createJsonResponse({ success: false, error: 'Sheet not found: ' + sheetName });
  
  var lastRow = sheet.getLastRow();
  if (lastRow === 0) return createJsonResponse({ success: true, data: [] });

  // สำหรับ Equipment บังคับดึงถึงคอลัมน์ HO (ประมาณ 223 คอลัมน์ -> ใช้ 225 เพื่อความปลอดภัย)
  // ส่วนข้อมูลประเภทอื่นใช้ getDataRange ปกติ
  var data;
  if (type === 'equipment') {
    var targetLastCol = 225; 
    data = sheet.getRange(1, 1, lastRow, targetLastCol).getValues();
  } else {
    data = sheet.getDataRange().getValues();
  }
  
  return createJsonResponse({ success: true, data: data });
}

function handleGetAreaData() {
  var ss = getSS();
  var sheet = ss.getSheetByName('Area_ref');
  if (!sheet) return createJsonResponse({ success: false, error: 'Area_ref sheet not found' });
  return createJsonResponse({ success: true, data: sheet.getDataRange().getValues() });
}

function getEquipmentOptionsFromColumn(columnLetter, startRow) {
  var ss = getSS();
  var inforSheet = ss.getSheetByName('infor');
  if (!inforSheet) return createJsonResponse({ success: false, error: "Sheet 'infor' not found" });
  
  var lastRow = inforSheet.getLastRow();
  if (lastRow < startRow) return createJsonResponse({ success: true, data: { equipment: [] } });

  var values = inforSheet.getRange(columnLetter + startRow + ":" + columnLetter + lastRow).getValues().flat().filter(String);
  var uniqueValues = [...new Set(values)].sort();

  return createJsonResponse({ success: true, data: { equipment: uniqueValues, status: ['Ready', 'Wait for test'] } });
}

function handleCreateFormEntry(e) {
  var ss = getSS();
  var sheetName = e.parameter.sheetName;
  var area = e.parameter.area;
  var action = e.parameter.action;

  if (!sheetName) {
    if (area === 'Pulp 2') sheetName = 'Pulp 2 Customerinfor';
    else if (area === 'NPP11') sheetName = 'NPP11 Customerinfor';
    else if (area === 'E/WTP') {
      sheetName = (action === 'createSupconStockEntry') ? 'ETP2A Customerinfor' : 'EWTP Customerinfor';
    }
  }

  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return createJsonResponse({ success: false, error: 'Sheet not found: ' + sheetName });

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var newRow = headers.map(function(header, index) {
    var h = header.toLowerCase().trim();
    if (index === 7 || h === 'record by') return e.parameter.recordBy;
    switch(h) {
      case 'date': return e.parameter.date;
      case 'equipment': return e.parameter.equipment;
      case 'model': return e.parameter.model;
      case 'number':
      case 'number (quantity)': return e.parameter.number;
      case 'add / use': return e.parameter.addOrUse;
      case 'status': return e.parameter.status;
      default: return "";
    }
  });

  sheet.appendRow(newRow);
  return createJsonResponse({ success: true, message: 'Added to ' + sheetName });
}

function handleCreatePmAc450Entry(e) {
  var ss = getSS();
  var sheet = ss.getSheetByName('PM AC450 Controller');
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var newRow = headers.map(function(h) { return e.parameter[h] || ''; });
  sheet.appendRow(newRow);
  return createJsonResponse({ success: true });
}

function handleCreatePmUpsEntry(e) {
  var ss = getSS();
  var sheet = ss.getSheetByName('PM UPS');
  var newRow = [];
  for (var i = 1; i <= 30; i++) { newRow.push(e.parameter['col' + i] || ''); }
  sheet.appendRow(newRow);
  return createJsonResponse({ success: true });
}

function handleGetUpsData() {
  var ss = getSS();
  var sheet = ss.getSheetByName('UPS_Data');
  if (!sheet) return createJsonResponse({ success: false, error: 'UPS_Data sheet not found' });
  return createJsonResponse({ success: true, data: sheet.getDataRange().getValues() });
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
