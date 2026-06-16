import { google } from 'googleapis';

let connectionSettings: any;

// Helper function to extract spreadsheet ID from URL or return as-is if already an ID
export function extractSpreadsheetId(input: string): string {
  // If it's already a clean ID (no slashes or special chars), return it
  if (!input.includes('/') && !input.includes('?')) {
    return input;
  }
  
  // Extract ID from full Google Sheets URL
  const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  
  // If no match, return the input (might be a direct ID)
  return input;
}

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-sheet',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Sheet not connected');
  }
  return accessToken;
}

export async function getUncachableGoogleSheetClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.sheets({ version: 'v4', auth: oauth2Client });
}

export async function readProductsFromSheet(spreadsheetId: string, range: string = 'Sheet1!A:H') {
  const sheets = await getUncachableGoogleSheetClient();
  
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
  });

  const rows = response.data.values || [];
  
  if (rows.length === 0) {
    throw new Error('No data found in spreadsheet');
  }

  const headers = rows[0];
  const products = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length === 0) continue;

    products.push({
      sku: row[0]?.trim() || '',
      name: row[1]?.trim() || '',
      category: row[2]?.trim() || '',
      supplier: row[3]?.trim() || '',
      cost_price: parseFloat(row[4]) || 0,
      selling_price: parseFloat(row[5]) || 0,
      stock_quantity: parseInt(row[6]) || 0,
      description: row[7]?.trim() || '',
    });
  }

  return products;
}

export async function readFireSalesFromSheet(spreadsheetId: string, range: string = 'Sheet1!A:H') {
  const sheets = await getUncachableGoogleSheetClient();
  
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
  });

  const rows = response.data.values || [];
  
  if (rows.length === 0) {
    throw new Error('No data found in spreadsheet');
  }

  const headers = rows[0];
  const fireSales = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length === 0) continue;

    fireSales.push({
      product_sku: row[0]?.trim() || '',
      name: row[1]?.trim() || '',
      sale_price: parseFloat(row[2]) || 0,
      discount_percentage: parseFloat(row[3]) || 0,
      stock_available: parseInt(row[4]) || 0,
      start_date: row[5]?.trim() || '',
      end_date: row[6]?.trim() || '',
      description: row[7]?.trim() || '',
    });
  }

  return fireSales;
}
