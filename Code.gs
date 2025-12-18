
/**
 * InvenGo Dashboard Backend - Google Apps Script
 */

function doGet(e) {
  var action = e.parameter.action;
  
  try {
    if (action === 'getData') {
      return handleGetData(e);
    } else if (action === 'getAreaData') {
      return handleGetAreaData();
    } else if (action === 'getUpsData') {
      return handleGetUpsData();
    }
    
    return createJsonResponse({ success: false, error: 'Unknown GET action' });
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
    }
    
    return createJsonResponse({ success: false, error: 'Unknown POST action' });
  } catch (error) {
    return createJsonResponse({ success: false, error: error.toString() });
  }
}

/**
 * ดึงข้อมูลจากชีตที่ระบุ
 */
function handleGetData(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var type = e.parameter.type;
  var sheetName = '';
  
  if (type === 'pm_ac450') {
    sheetName = 'PM AC450 Controller';
  } else if (type === 'pm_ups') {
    sheetName = 'PM UPS';
  } else {
    // Default or other types
    sheetName = e.parameter.sheetName || 'Stock';
  }
  
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return createJsonResponse({ success: false, error: 'Sheet not found: ' + sheetName });
  
  var data = sheet.getDataRange().getValues();
  return createJsonResponse({ success: true, data: data });
}

/**
 * ดึงข้อมูล Area Reference (Area_ref)
 */
function handleGetAreaData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Area_ref');
  if (!sheet) return createJsonResponse({ success: false, error: 'Area_ref sheet not found' });
  
  var data = sheet.getDataRange().getValues();
  return createJsonResponse({ success: true, data: data });
}

/**
 * บันทึกข้อมูล PM AC450
 */
function handleCreatePmAc450Entry(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = e.parameter.sheetName || 'PM AC450 Controller';
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return createJsonResponse({ success: false, error: 'Sheet not found' });
  
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var newRow = [];
  
  // ตรวจสอบ W/O No ซ้ำ (คอลัมน์ A)
  var woValue = e.parameter[headers[0]];
  var existingWo = sheet.getRange(2, 1, sheet.getLastRow(), 1).getValues().flat();
  if (existingWo.indexOf(woValue) !== -1) {
    return createJsonResponse({ success: false, error: 'Duplicate Work Order No.' });
  }
  
  // จัดเตรียมข้อมูลตาม Header
  for (var i = 0; i < headers.length; i++) {
    var val = e.parameter[headers[i]] || '';
    newRow.push(val);
  }
  
  sheet.appendRow(newRow);
  return createJsonResponse({ success: true });
}

/**
 * Helper: สร้าง JSON Response
 */
function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
