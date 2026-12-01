import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { USE_DUMMY_DATA, DEFAULT_TEAM, mergeTeam } from '../config';
import { useApp } from './AppContext';
import { initialShopState } from '../data/dummyShop';
import { getPublic, adminCall, fileToBase64 } from '../services/api';
import { applySaleBill, applyPurchaseBill, upsertProduct, removeProduct, toPublic } from '../utils/shopLogic';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);
const EMPTY = { products: [], sales: [], purchases: [], inventory: [] };

export function ShopProvider({ children }) {
  const { settings, token, configured, guard } = useApp();
  const [demo, setDemo] = useState(initialShopState);               // demo records (never mixed with live)
  const [demoShop, setDemoShop] = useState({ name: 'Apna Chai Dukan', logo: '' });
  const [demoTeam, setDemoTeam] = useState(DEFAULT_TEAM);          // demo team profiles (session only)
  const [demoGallery, setDemoGallery] = useState([]);                // demo gallery images (session only)
  const [live, setLive] = useState(EMPTY);                           // admin-only live data
  const [pub, setPub] = useState({ shop: { name: '', logo: '' }, products: [], team: null, gallery: [] });
  const [loadingPub, setLoadingPub] = useState(!USE_DUMMY_DATA);
  const [pubError, setPubError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPublic = useCallback(async () => {
    if (USE_DUMMY_DATA) return;
    if (!configured) { setPubError('The menu is not available yet: the Google Apps Script URL is not set.'); setLoadingPub(false); return; }
    setLoadingPub(true); setPubError('');
    try { setPub(await getPublic(settings.endpoint)); } catch (e) { setPubError(e.message); } finally { setLoadingPub(false); }
  }, [configured, settings.endpoint]);
  useEffect(() => { loadPublic(); }, [loadPublic]);

  const loadAdmin = useCallback(async () => {
    if (USE_DUMMY_DATA) return;
    if (!token) { setLive(EMPTY); return; }
    setLoading(true); setError('');
    try { setLive(await guard(() => adminCall(settings.endpoint, token, 'adminData'))); } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [token, settings.endpoint, guard]);
  useEffect(() => { loadAdmin(); }, [loadAdmin]);

  const data = USE_DUMMY_DATA ? demo : live;
  const team = useMemo(() => mergeTeam(USE_DUMMY_DATA ? demoTeam : pub.team), [demoTeam, pub.team]);
  const publicView = useMemo(() => (USE_DUMMY_DATA
    ? { shop: demoShop, products: toPublic(demo.products), team, gallery: demoGallery }
    : { ...pub, team, gallery: Array.isArray(pub.gallery) ? pub.gallery : [] }), [demo, demoShop, pub, team, demoGallery]);
  const call = (action, payload) => guard(() => adminCall(settings.endpoint, token, action, payload));
  const b64 = async (f) => ({ name: f.name, mimeType: f.type, data: await fileToBase64(f) });

  const saveProduct = async (p, file) => {
    if (USE_DUMMY_DATA) { setDemo(upsertProduct(demo, { ...p, image: file ? URL.createObjectURL(file) : p.image })); return; }
    await call('saveProduct', { ...p, ...(file ? { imageFile: await b64(file) } : {}) });
    await Promise.all([loadAdmin(), loadPublic()]);
  };
  const deleteProduct = async (id) => {
    if (USE_DUMMY_DATA) { setDemo(removeProduct(demo, id)); return; }
    await call('deleteProduct', { id }); await Promise.all([loadAdmin(), loadPublic()]);
  };
  const addSale = async (s) => {
    if (USE_DUMMY_DATA) { setDemo(applySaleBill(demo, s, s.allowNegativeStock)); return; }
    await call('addSale', s); await loadAdmin();
  };
  const addPurchase = async (p, file) => {
    if (USE_DUMMY_DATA) { setDemo(applyPurchaseBill(demo, { ...p, receipt: file ? '(demo receipt)' : '' })); return; }
    await call('addPurchase', { ...p, ...(file ? { receipt: await b64(file) } : {}) }); await loadAdmin(); await loadPublic();
  };
  const saveSiteSettings = async ({ shopName, logoUrl }) => {
    if (USE_DUMMY_DATA) { setDemoShop({ name: shopName, logo: logoUrl }); return; }
    await call('saveSettings', { shopName, logoUrl }); await loadPublic();
  };
  // team = { founder: {name,title,description,photo}, cofounder: {...}, ceo: {...} }; files = { founder: File, ... }
  const saveTeam = async (teamData, files = {}) => {
    if (USE_DUMMY_DATA) {
      const next = {};
      Object.keys(teamData).forEach((k) => { next[k] = { ...teamData[k], photo: files[k] ? URL.createObjectURL(files[k]) : teamData[k].photo }; });
      setDemoTeam(next); return;
    }
    const photoFiles = {};
    for (const k of Object.keys(files)) if (files[k]) photoFiles[k] = await b64(files[k]);
    try {
      await call('saveTeam', { team: teamData, photoFiles });
    } catch (e) {
      // "Unknown action" means the deployed Google Apps Script is an older version without saveTeam.
      if (/unknown action/i.test(e.message)) throw new Error('Your Google Apps Script is not updated yet. Paste the latest Code.gs, then Deploy > Manage deployments > Edit > New version > Deploy.');
      throw e;
    }
    await loadPublic();
  };
  // About-page gallery. data = { id?, caption }, file = image File (required when adding).
  const saveGalleryImage = async (data, file) => {
    if (USE_DUMMY_DATA) {
      const url = file ? URL.createObjectURL(file) : null;
      setDemoGallery((g) => (data.id
        ? g.map((x) => (x.id === data.id ? { ...x, caption: data.caption, url: url || x.url } : x))
        : [...g, { id: `G${Date.now()}`, url, caption: data.caption }]));
      return;
    }
    await call('saveGalleryImage', { ...data, ...(file ? { imageFile: await b64(file) } : {}) });
    await loadPublic();
  };
  const deleteGalleryImage = async (id) => {
    if (USE_DUMMY_DATA) { setDemoGallery((g) => g.filter((x) => x.id !== id)); return; }
    await call('deleteGalleryImage', { id }); await loadPublic();
  };
  const reorderGallery = async (ids) => {
    if (USE_DUMMY_DATA) { setDemoGallery((g) => ids.map((id) => g.find((x) => x.id === id)).filter(Boolean)); return; }
    await call('reorderGallery', { order: ids }); await loadPublic();
  };
  const serverProfit = (from, to) => call('profitSummary', { from, to });

  return (
    <Ctx.Provider value={{ ...data, publicView, loadingPub, pubError, loadPublic, loading, error, loadAdmin, saveProduct, deleteProduct, addSale, addPurchase, saveSiteSettings, saveTeam, saveGalleryImage, deleteGalleryImage, reorderGallery, serverProfit }}>
      {children}
    </Ctx.Provider>
  );
}