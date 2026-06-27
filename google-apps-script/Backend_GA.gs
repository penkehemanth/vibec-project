// RK Health - Google Apps Script Backend
// Deploy as Web App: Execute as Me, Who has access: Anyone
//
// Prerequisites:
// 1. Create a Google Sheet with 4 tabs: appointments, medications, records, summaries
// 2. Set SHEET_ID below
// 3. Set YOUR_TWILIO_SID and YOUR_TWILIO_TOKEN (optional - for SMS)
// 4. Set YOUR_GROQ_API_KEY (optional - for AI summaries)
// 5. Deploy > New deployment > Web app > Execute as: Me, Access: Anyone

const SHEET_ID = '11KVr0yUFY287i3SbzOcsOYi8FncGBFPz';

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const endpoint = data.endpoint || '';
    const result = routeRequest(endpoint, data, e);
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

function routeRequest(action, data, e) {
  switch (action) {
    case 'appointments':
      return getSheetData('appointments');
    case 'appointment':
      return !data.id ? createSheetRow('appointments', data) : updateSheetRow('appointments', data.id, data);
    case 'medications':
      return getSheetData('medications');
    case 'medication':
      return !data.id ? createSheetRow('medications', data) : updateSheetRow('medications', data.id, data);
    case 'records':
      return getSheetData('records');
    case 'record':
      return !data.id ? createSheetRow('records', data) : updateSheetRow('records', data.id, data);
    case 'delete':
      return deleteSheetRow(data.sheet, data.id);
    case 'send-sms':
      return sendSMS(data);
    case 'generate-summary':
      return generateAISummary(data);
    case 'get-summary':
      return getSummary(data.appointmentId);
    default:
      return { error: 'Unknown action: ' + action };
  }
}

// ---- Normalize header names (case-insensitive match) ----
// Sheet headers like "patientname" will match frontend keys like "patientName"
const HEADER_MAP = {
  patientname: 'patientName', patient_name: 'patientName',
  doctorname: 'doctorName', doctor_name: 'doctorName',
  medicinename: 'medicineName', medicine_name: 'medicineName',
  startdate: 'startDate', start_date: 'startDate',
  enddate: 'endDate', end_date: 'endDate',
  reminderstatus: 'reminderStatus', reminder_status: 'reminderStatus',
  createdat: 'createdAt', created_at: 'createdAt',
  appointmentid: 'appointmentId', appointment_id: 'appointmentId',
  generatedat: 'generatedAt', generated_at: 'generatedAt',
};

function normalizeHeader(h) {
  var key = h.toString().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return HEADER_MAP[key] || key;
}

function matchKey(sheetHeader, data) {
  var normalized = normalizeHeader(sheetHeader);
  if (data[normalized] !== undefined) return data[normalized];
  var lower = sheetHeader.toString().toLowerCase();
  for (var k in data) {
    if (k.toLowerCase() === lower) return data[k];
  }
  return undefined;
}

// ---- Sheet Operations ----

function getSheetData(sheetName) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return { data: [] };
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return { data: [] };
  const headers = rows[0];
  const data = rows.slice(1).map((r, i) => {
    const row = { id: String(i + 1) };
    headers.forEach((h, j) => { row[normalizeHeader(h)] = r[j]; });
    return row;
  });
  return { data };
}

function createSheetRow(sheetName, data) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  const headers = sheet.getDataRange().getValues()[0];
  // Try exact match first, then case-insensitive
  var row = headers.map(function(h) {
    var val = data[h];
    if (val !== undefined) return val;
    var lower = h.toString().toLowerCase();
    for (var k in data) {
      if (k.toLowerCase() === lower) return data[k];
    }
    return '';
  });
  sheet.appendRow(row);
  return { data: { id: String(sheet.getLastRow()), ...data } };
}

function updateSheetRow(sheetName, id, data) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  const headers = sheet.getDataRange().getValues()[0];
  const rowNum = parseInt(id) + 1;
  headers.forEach(function(h, i) {
    var val = matchKey(h, data);
    if (val !== undefined) sheet.getRange(rowNum, i + 1).setValue(val);
  });
  return { data: { id: id, ...data } };
}

function deleteSheetRow(sheetName, id) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  const rowNum = parseInt(id) + 1;
  sheet.deleteRow(rowNum);
  return { success: true };
}

// ---- SMS (Twilio) ----

function sendSMS(data) {
  const accountSid = 'YOUR_TWILIO_SID';
  const authToken = 'YOUR_TWILIO_AUTH_TOKEN';
  if (accountSid === 'YOUR_TWILIO_SID') {
    return { success: false, error: 'Twilio not configured' };
  }
  const options = {
    method: 'post',
    contentType: 'application/x-www-form-urlencoded',
    payload: { To: data.phone, Body: data.message },
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(accountSid + ':' + authToken) }
  };
  const resp = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + accountSid + '/Messages.json', options);
  return JSON.parse(resp.getContentText());
}

// ---- AI Summary (Groq LLaMA) ----

function generateAISummary(data) {
  const appointment = data.appointment;
  const prompt = `You are a helpful medical assistant. Generate a patient-friendly health visit summary with these sections:

Patient: ${appointment.patientName || 'Patient'}
Doctor: ${appointment.doctorName}
Date: ${appointment.date}
Time: ${appointment.time}
Visit Title: ${appointment.title}
Doctor Notes: ${appointment.notes || 'No specific notes'}

Write a concise summary with:
1. **Visit Overview**: What this appointment was about
2. **Key Findings**: What the doctor noted
3. **Medication Guidance**: Any medications discussed
4. **Follow-up Advice**: When to follow up

Keep it simple, clear, and patient-friendly. Use plain language.`;

  try {
    const result = callGroqAPI(prompt);
    const summary = result.choices && result.choices[0] ? result.choices[0].message.content : 'AI summary unavailable.';

    const aiData = {
      id: 'sum_' + String(Date.now()),
      appointmentId: appointment.id || '',
      summary: summary,
      followUp: extractSection(summary, 'Follow-up'),
      medications: extractSection(summary, 'Medication'),
      generatedAt: new Date().toISOString()
    };

    saveSummary(aiData);
    return { data: aiData };
  } catch (err) {
    // Fallback if Groq API fails
    const fallback = {
      id: 'sum_' + String(Date.now()),
      appointmentId: appointment.id || '',
      summary: 'Visit with Dr. ' + appointment.doctorName + ' on ' + appointment.date + '.\n\nPurpose: ' + appointment.title + '\n\n' + (appointment.notes ? 'Notes: ' + appointment.notes : ''),
      followUp: 'Schedule a follow-up as recommended by your doctor.',
      medications: 'Follow your prescribed medication schedule.',
      generatedAt: new Date().toISOString()
    };
    saveSummary(fallback);
    return { data: fallback };
  }
}

function getSummary(appointmentId) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('summaries');
  if (!sheet) return { data: null };
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return { data: null };
  const headers = rows[0];
  for (let i = rows.length - 1; i >= 1; i--) {
    const row = {};
    headers.forEach((h, j) => { row[h] = rows[i][j]; });
    if (row.appointmentId === appointmentId) {
      row.id = 'sum_' + String(i);
      return { data: row };
    }
  }
  return { data: null };
}

function saveSummary(data) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName('summaries');
  if (!sheet) {
    sheet = ss.insertSheet('summaries');
    sheet.appendRow(['id', 'appointmentId', 'summary', 'followUp', 'medications', 'generatedAt']);
  }
  const headers = sheet.getDataRange().getValues()[0];
  const row = headers.map((h) => data[h] !== undefined ? data[h] : '');
  sheet.appendRow(row);
}

function callGroqAPI(prompt) {
  const apiKey = 'YOUR_GROQ_API_KEY';
  if (apiKey === 'YOUR_GROQ_API_KEY') {
    throw new Error('Groq API key not configured');
  }
  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 500
    }),
    headers: { Authorization: 'Bearer ' + apiKey }
  };
  const resp = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', options);
  return JSON.parse(resp.getContentText());
}

function extractSection(text, sectionName) {
  const regex = new RegExp('\\*\\*' + sectionName + '[^*]*\\*\\*\\s*:?\\s*([^\\n]+(?:\\n(?!\\*\\*)[^\\n]+)*)', 'i');
  const match = text.match(regex);
  if (match) return match[1].trim();
  // Try markdown heading format
  const mdRegex = new RegExp('###\\s*' + sectionName + '[^\\n]*\\n([^#]+)', 'i');
  const mdMatch = text.match(mdRegex);
  if (mdMatch) return mdMatch[1].trim();
  return '';
}
