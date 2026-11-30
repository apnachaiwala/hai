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

// ---------------------------------------------------------------
// Footer, About Us and developer credit
// ---------------------------------------------------------------
// NEED TO UPDATE: describe your shop in your own words (shown in the footer and on the About Us page).
export const ABOUT_TEXT = 'युवा साथी! is a local tea stall serving Cheap & Best chai.';

// NEED TO UPDATE: add your real support details. Empty values are simply not shown (nothing is invented).
export const SUPPORT = {
  email: '',   // e.g. 'shop@example.com'
  phone: '',   // e.g. '+91 00000 00000'
  address: '', // shop address
  note: '',    // optional one-line message, e.g. opening hours
};

export const DEVELOPER = {
  name: 'Rajan',
  portfolioUrl: 'https://shudhgarib.github.io/web/',
  // NEED TO UPDATE: Replace with Rajan's actual profile photo URL.
  // Use an https:// link, or put the photo in the project's public folder and use './rajan.jpg'.
  // Leave empty to show a circle with the initial "R".
  photoUrl: './rajan-profile.png',
};

// Team shown on the About Us page. Names, photos, titles and descriptions are edited by the admin in
// Settings -> Manage Team Profiles and stored in the Google Sheet ("Admin Settings" tab).
// NEED TO UPDATE: nothing in code – open Settings after login and fill in Founder, Co-founder and CEO.
export const TEAM_ROLES = [
  { key: 'founder', label: 'Founder' },
  { key: 'cofounder', label: 'Co-founder' },
  { key: 'ceo', label: 'CEO' },
];
export const DEFAULT_TEAM = Object.fromEntries(
  TEAM_ROLES.map(({ key, label }) => [key, { name: '', title: label, description: '', photo: '' }])
);
// Combine what the server saved with the defaults (empty saved values keep the default).
export function mergeTeam(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return Object.fromEntries(
    TEAM_ROLES.map(({ key }) => {
      const given = Object.fromEntries(Object.entries(s[key] || {}).filter(([, v]) => typeof v === 'string' && v !== ''));
      return [key, { ...DEFAULT_TEAM[key], ...given }];
    })
  );
}