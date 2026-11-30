import { useState } from "react";
import { X, Plus, RefreshCw } from "lucide-react";
import { useApp } from "../context/AppContext";
import { USE_DUMMY_DATA } from "../config";
import { fetchEmployees } from "../services/api";
import { useShop } from "../context/ShopContext";
import TeamManager from "../components/TeamManager";

function ListEditor({ label, items, onChange }) {
  const [v, setV] = useState("");
  const add = () => {
    const x = v.trim();
    if (!x || x.length > 60) return;
    if (items.some((i) => i.toLowerCase() === x.toLowerCase())) return setV("");
    onChange([...items, x]);
    setV("");
  };
  const remove = (i) => {
    if (
      window.confirm(
        `Remove "${i}" from the list? Old expense records are not changed.`,
      )
    )
      onChange(items.filter((x) => x !== i));
  };
  return (
    <div>
      <p className="label">{label}</p>
      <div className="mb-2 flex flex-wrap gap-2">
        {items.map((i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 rounded-full bg-white border border-brown-200 py-1 pl-3 pr-1 text-sm"
          >
            {i}
            <button
              onClick={() => remove(i)}
              aria-label={`Remove ${i}`}
              className="rounded-full p-1 hover:bg-cream-200"
            >
              <X size={14} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="input"
          value={v}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder="Type a name and press Add"
        />
        <button className="btn-primary" onClick={add}>
          <Plus size={18} /> Add
        </button>
      </div>
    </div>
  );
}

export default function Settings() {
  const {
    settings,
    saveSettings,
    resetSettings,
    notify,
    configured,
    refresh,
    token,
  } = useApp();
  const { publicView, saveSiteSettings } = useShop();
  const [shop, setShop] = useState(publicView.shop.name || settings.shopName);
  const [logo, setLogo] = useState(publicView.shop.logo || "");
  const [cur, setCur] = useState(settings.currency);
  const [url, setUrl] = useState(
    settings.endpoint === "PASTE_YOUR_WEB_APP_URL_HERE"
      ? ""
      : settings.endpoint,
  );

  const saveGeneral = async () => {
    const u = url.trim();
    if (u && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(u))
      return notify(
        "error",
        "The URL must look like https://script.google.com/macros/s/…/exec",
      );
    const lg = logo.trim();
    if (lg && !/^(https:\/\/|\.\/)/.test(lg))
      return notify(
        "error",
        "Logo must be an https:// link (or leave it empty for the default logo).",
      );
    try {
      await saveSiteSettings({
        shopName: shop.trim() || "Apna Chai Dukan",
        logoUrl: lg,
      });
    } catch (e) {
      return notify("error", e.message);
    }
    saveSettings({
      shopName: shop.trim() || "Apna Chai Dukan",
      currency: cur,
      endpoint: u,
    });
    notify("success", "Settings saved on this device.");
  };
  const sync = async () => {
    try {
      const list = await fetchEmployees(settings.endpoint, token);
      if (list.length) {
        saveSettings({ employees: list });
        notify("success", "Employee list copied from your Google Sheet.");
      }
    } catch (e) {
      notify("error", e.message);
    }
  };
  const reset = () => {
    if (window.confirm("Reset all settings on this device to the defaults?")) {
      resetSettings();
      window.location.reload();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Settings</h1>
      <p className="text-sm text-brown-700">
        Settings are saved in this phone/browser only. Each device needs the Web
        App URL once.
      </p>
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="shop">
            Shop name (shown to everyone)
          </label>
          <input
            id="shop"
            className="input"
            value={shop}
            onChange={(e) => setShop(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="logo">
            Shop logo image link (https://…, empty = default logo)
          </label>
          <input
            id="logo"
            className="input"
            value={logo}
            onChange={(e) => setLogo(e.target.value)}
            placeholder="https://example.com/logo.png"
          />
          <p className="mt-1 text-xs">
            To use a local image, put it in the project’s public folder and
            enter ./yourfile.png. Shop name and logo are saved to the Google
            Sheet so every visitor sees them.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="cur">
            Currency
          </label>
          <select
            id="cur"
            className="input"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          >
            <option value="INR">INR – Indian Rupee (₹)</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="url">
            Google Apps Script API endpoint
          </label>
          <input
            id="url"
            className="input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/…/exec"
          />
          <p className="mt-1 text-xs">
            {USE_DUMMY_DATA
              ? "Demo mode is on, so this URL is not used yet."
              : configured
                ? "URL looks valid."
                : "Not set yet."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={saveGeneral}>
            Save settings
          </button>
          {!USE_DUMMY_DATA && (
            <button className="btn-ghost" onClick={refresh}>
              <RefreshCw size={16} /> Reload data
            </button>
          )}
        </div>
      </div>
      <div className="card space-y-5">
        <ListEditor
          label="Employees"
          items={settings.employees}
          onChange={(employees) => saveSettings({ employees })}
        />
        {!USE_DUMMY_DATA && configured && (
          <button className="btn-ghost" onClick={sync}>
            <RefreshCw size={16} /> Copy employee list from Google Sheet
          </button>
        )}
        <ListEditor
          label="Product suggestions"
          items={settings.products}
          onChange={(products) => saveSettings({ products })}
        />
      </div>
      <TeamManager />
      <button className="btn-ghost" onClick={reset}>
        Reset settings to defaults
      </button>
    </div>
  );
}
