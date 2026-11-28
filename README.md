# Apna Chai Dukan – Shop Website (menu, expenses, sales, stock, profit)

React + Vite + Tailwind website. Data: your Google Sheet. Receipts/photos: your Google Drive. Backend: Google Apps Script. Hosting: GitHub Pages (free).

## How the data fits together
```
Existing expense tab (date | employee name | product name | leter/kg | price | receipt)   <- UNCHANGED
        = OPERATING EXPENSES (ingredients for chai, gas, cups, rent, wages)

Products ──< Inventory (1 row per tracked product: qty, average cost)
   │  └──< Purchases (stock you buy to resell)  -> raises stock, updates average cost
   └─────< Sales     (what you sell)              -> lowers stock, saves cost of the units sold
Admin Settings (shop name, logo link)
```
## How profit is calculated
- **Sales revenue** = sum of Sales `total_amount` in the date range.
- **Cost of goods sold (COGS)** = quantity sold × the **weighted average cost** at the moment of sale (saved on the sale row, so old profit never changes later).
  Average cost after a purchase = (old qty × old avg + new qty × new price) ÷ (old qty + new qty).
- **Gross profit** = revenue − COGS.
- **Net profit** = gross profit − operating expenses (the existing expense tab, same date range).
- **No double counting:** items you buy to resell go in **Purchases** (they reach profit through COGS when sold). Do **not** also type them in Expenses. Items consumed to make chai (milk, tea, sugar, gas, cups) go in **Expenses**.
- Products have a **Track stock** tick. Chai (made from ingredients) = untracked, no COGS. Biscuits/bottles = tracked.
- **Estimated profit:** a new product's opening stock is valued at the purchase price you type. Sales from that stock are flagged "estimated" until you record a real purchase.
- Dates use Asia/Kolkata. Per-product "expense allocation" shares operating expenses by revenue share.

## Run it on your computer (demo mode)
`npm install` then `npm run dev`. Demo mode (`USE_DUMMY_DATA = true` in `src/config.js`) uses sample data only. Triple-click the shop name, password in demo mode: **demo**.

## Go live
1. **Sheet:** keep your expense tab as it is. Copy the Spreadsheet ID from its URL.
2. **Drive:** folder "Apna Chai Dukan Receipts" (private) and a second folder "Apna Chai Dukan Product Photos". Copy both folder IDs.
3. **Apps Script:** new project at script.google.com, paste `apps-script/Code.gs`. In *Project Settings* tick "Show appsscript.json" and paste `apps-script/appsscript.json` (sets timezone Asia/Kolkata). Fill the `NEED TO UPDATE` values.
4. Run `setupSheets` once (creates Products, Sales, Purchases, Inventory, Admin Settings tabs; allow permissions).
5. **Admin password:** Project Settings → Script properties → add `ADMIN_PASSWORD` = your password. Optional `ADMIN_SESSION_MINUTES` (default 30, max 360).
   // NEED TO UPDATE: Configure admin password in Google Apps Script PropertiesService.
   Never put the password in the code, this README, or GitHub. A 6-digit number is weak; a longer password is safer.
6. **Deploy → New deployment → Web app**, Execute as **Me**, access **Anyone**. Copy the `/exec` URL. After any later code change use *Manage deployments → New version*.
7. Put the URL in `src/config.js` (`APPS_SCRIPT_URL`) **or** in GitHub: repo → Settings → Secrets and variables → Actions → **Variables** → `APPS_SCRIPT_URL`. Set `USE_DUMMY_DATA = false`.
8. Push to GitHub (below). Open the site, triple-click the shop name, log in.

## GitHub Pages
```
git init && git add . && git commit -m "Shop website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/apna-chai-dukan.git
git push -u origin main
```
Repo → Settings → Pages → Source: **GitHub Actions**. Site: `https://YOUR-USERNAME.github.io/apna-chai-dukan/`.

## Public menu uses JSONP (CORS fix)
Browsers can block `fetch` calls to Apps Script from another origin (for example `http://localhost:5173`). The public menu therefore loads with **JSONP**: the site adds a `<script src=".../exec?action=getPublicProducts&callback=acdJsonp_xxxx">` tag and Apps Script answers with `acdJsonp_xxxx({...});`.
- Only `getPublicProducts` supports `callback`. The name must match `acdJsonp_` + letters/digits/underscore, otherwise it is refused.
- The response still contains only name, image, description, selling price and availability (no purchase price, stock numbers or admin data).
- Login and every admin action still use `fetch` POST with a session token (not JSONP, no `no-cors`). Without `callback`, `getPublicProducts` still returns plain JSON.
- Errors/timeouts: a failed script load or no reply within 15 s shows an error box with "Try again".
- **After changing `Code.gs` you must redeploy:** Deploy → Manage deployments → pencil icon → Version: **New version** → Deploy. The `/exec` URL stays the same.
- If the menu still fails: open the `/exec` URL in a **private window**. If you see a Google sign-in page instead of JSON, set *Who has access* to **Anyone** and redeploy. JSONP cannot work through a login page, and the same setting is also needed for admin login (POST) to work from localhost.

### Testing the JSONP change
1. Private window: `YOUR_URL?action=getPublicProducts&callback=acdJsonp_test` → text starting `acdJsonp_test({"success":true`.
2. `YOUR_URL?action=getPublicProducts&callback=alert(1)` → `{"success":false,"error":"Invalid callback name."}`.
3. `YOUR_URL?action=adminData&callback=acdJsonp_test` → plain JSON "Login required" (no callback wrapper).
4. `npm run dev` (with `USE_DUMMY_DATA = false`) → Home shows the menu without a CORS error in the console. Turn off Wi-Fi and reload → error box appears (after the timeout) and "Try again" works once you are online.
5. Menu has no purchase price anywhere (view the response in the Network tab).

## Security – what is and isn't protected
- Triple-click only reveals the login box. The password is checked **only in Apps Script** against the script property; the website code contains no password.
- Public API (`getPublicProducts`, plain JSON or JSONP) returns only: name, image, description, selling price, available/unavailable. Purchase prices, stock numbers, sales, expenses and profit are returned **only** with a valid session token (random token, only its hash is stored, sliding inactivity timeout, logout deletes it).
- 5 wrong passwords lock logins for 15 minutes (global, since Apps Script cannot see the visitor's IP; this also means someone could lock you out for 15 min).
- Limits: one shared admin password (no separate staff accounts or audit trail); the session is kept in the tab (cleared when the tab closes); the Apps Script cache can occasionally end a session early, then just log in again; product photos are public on purpose; receipts are private by default (`RECEIPT_SHARING`).
- **Existing expense features are now admin-only** (the expense list and API are no longer public).
- Edit/delete of *expense rows* is not provided (fix in the Sheet). Deleting a product keeps past sales and purchases.

## Testing checklist
1. Logged out: Home/Products show menu with selling prices only.
2. Triple-click shop name → password box. 3. Right password → Admin Dashboard. 4. Wrong password → "Incorrect password. Please try again."
5. In a private window open `YOUR_URL?action=getExpenses` and `?action=adminData` → must say "Login required", and `?action=getPublicProducts` must contain no purchase price.
6. Add/edit a product with a photo. 7. Record a purchase → stock up, average cost updates. 8. Record a sale → stock down; try selling more than stock (needs approval box); change price (override noted).
9. Inventory page matches Products stock. 10. Profit uses average cost (check COGS = qty × avg cost in Sales tab).
11. Add an expense → net profit falls by that amount. 12. Try every date filter incl. across 31 Dec → 1 Jan.
13. Make stock fall below minimum → alert + "Record purchase" button. 14. Logout, then press Back → admin pages redirect; old token no longer works.
15. Expense dashboard/add/list/reports still work. 16. GitHub Actions deploy turns green and the live site works (menu, login, a test sale, a receipt upload).
