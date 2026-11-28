// ---------------------------------------------------------------
// NEED TO UPDATE: Set false after backend integration is complete.
// NEED TO UPDATE: Set USE_DUMMY_DATA = false after Google Apps Script integration.
// true  = demo records only (never sent to / mixed with Google Sheets)
// false = live data from Google Sheets through Apps Script
// ---------------------------------------------------------------
export const USE_DUMMY_DATA = false;

// NEED TO UPDATE: Replace with deployed Google Apps Script Web App URL
// (looks like https://script.google.com/macros/s/AKfy.../exec)
// Or set the GitHub repository variable APPS_SCRIPT_URL (see README) and leave this line alone.
// The URL must be set BEFORE admin login works (login talks to this URL).
export const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbyjhXfNh8kJTeBXTindt2raR5XsdF5KIHtIfGIW4vT8xA-3zlNZXG7hre2n5B5Jbb5z/exec';

export const MAX_FILE_MB = 5;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

export const DEFAULT_SETTINGS = {
  shopName: 'Apna Chai Dukan',
  employees: ['Mohan', 'Dharam', 'Aadarsh', 'unknown'],
  products: ['Milk', 'Tea Powder', 'Sugar', 'Ginger', 'Cardamom', 'Gas Cylinder', 'Paper Cups', 'Disposable Glasses', 'Biscuits', 'Water'],
  currency: 'INR',
  endpoint: APPS_SCRIPT_URL,
};
