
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

/**
 * ฟังก์ชันสำหรับบันทึกรูปภาพ Base64 ลงใน Google Drive และคืนค่าเป็น URL ลิงก์สั้น
 */
function saveImageToDrive(base64Data, fileName) {
  if (!base64Data || typeof base64Data !== 'string' || base64Data.indexOf('data:image') !== 0) {
    return base64Data;
  }
  
  try {
    const folderName = "InvenGo_PM_Photos";
    const folders = DriveApp.getFoldersByName(folderName);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
    
    const contentType = base64Data.substring(5, base64Data.indexOf(';'));
    const bytes = Utilities.base64Decode(base64Data.split(',')[1]);
    const blob = Utilities.newBlob(bytes, contentType, fileName);
    const file = folder.createFile(blob);
    
    // ตั้งค่าให้ใครที่มีลิงก์สามารถดูได้ (สำหรับการแสดงผลใน Web App)
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // คืนค่าเป็น Direct Link สำหรับแสดงผลรูปภาพ
    return "https://drive.google.com/uc?export=view&id=" + file.getId();
  } catch (e) {
    console.error("Error saving image: " + e.toString());
    return base64Data; // หากล้มเหลวให้เก็บ Base64 เดิมไว้ก่อน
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
  
  var wo = e.parameter[headers[0]] || "NoWO";
  var timestamp = new Date().getTime();

  var newRow = headers.map(function(h) {
    var val = e.parameter[h] || '';
    // ตรวจสอบว่าเป็นรูปภาพหรือไม่
    if (typeof val === 'string' && val.indexOf('data:image') === 0) {
      var safeHeader = h.replace(/[^a-z0-9]/gi, '_').substring(0, 15);
      var fileName = "AC450_" + wo + "_" + safeHeader + "_" + timestamp + ".jpg";
      return saveImageToDrive(val, fileName);
    }
    return val;
  });
  
  sheet.appendRow(newRow);
  return createJsonResponse({ success: true });
}

function handleCreatePmUpsEntry(e) {
  var ss = getSS();
  var sheet = ss.getSheetByName('PM UPS');
  
  var wo = e.parameter['col1'] || "NoWO";
  var timestamp = new Date().getTime();
  
  var newRow = [];
  for (var i = 1; i <= 35; i++) {
    var val = e.parameter['col' + i] || '';
    if (typeof val === 'string' && val.indexOf('data:image') === 0) {
      var fileName = "UPS_" + wo + "_col" + i + "_" + timestamp + ".jpg";
      val = saveImageToDrive(val, fileName);
    }
    newRow.push(val);
  }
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
