import { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Loader2, ImagePlus, Replace, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import { USE_DUMMY_DATA, MAX_FILE_MB } from '../config';
import { Field } from './Field';
import FilePick from './FilePick';

const MAX_IMAGES = 50;
const RECOMMENDED = 10;
const OK_TYPES = ['image/jpeg', 'image/png'];

function Row({ img, index, total, busy, onSaveCaption, onReplace, onDelete, onMove }) {
  const { notify } = useApp();
  const [cap, setCap] = useState(img.caption);
  const [bad, setBad] = useState(false);
  const pickReplacement = (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) return notify('error', 'Use a JPG or PNG image.');
    if (f.size > MAX_FILE_MB * 1024 * 1024) return notify('error', `Image is too big. Maximum is ${MAX_FILE_MB} MB.`);
    onReplace(img, cap, f);
  };
  return (
    <li className="grid gap-3 rounded-xl border border-brown-200 bg-white p-3 sm:grid-cols-[auto_1fr]">
      <div className="flex h-20 w-28 items-center justify-center overflow-hidden rounded-lg bg-cream-200">
        {bad ? <span className="text-xs text-brown-700">No preview</span> : <img src={img.url} alt={img.caption} className="h-full w-full object-cover" onError={() => setBad(true)} />}
      </div>
      <div className="space-y-2">
        <Field label={`Caption for image ${index + 1}`} id={`gc-${img.id}`}>
          <input id={`gc-${img.id}`} className="input" maxLength={120} value={cap} onChange={(e) => setCap(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary px-3 py-1.5 text-sm" disabled={busy || !cap.trim() || cap.trim() === img.caption} onClick={() => onSaveCaption(img, cap.trim())}><Save size={14} /> Save caption</button>
          <label className={`btn-ghost cursor-pointer px-3 py-1.5 text-sm ${busy ? 'pointer-events-none opacity-60' : ''}`}><Replace size={14} /> Replace image
            <input type="file" accept=".jpg,.jpeg,.png" className="sr-only" onChange={pickReplacement} disabled={busy} /></label>
          <button type="button" className="btn-ghost px-2 py-1.5" disabled={busy || index === 0} onClick={() => onMove(index, -1)} aria-label="Move up"><ArrowUp size={16} /></button>
          <button type="button" className="btn-ghost px-2 py-1.5" disabled={busy || index === total - 1} onClick={() => onMove(index, 1)} aria-label="Move down"><ArrowDown size={16} /></button>
          <button type="button" className="btn-ghost px-2 py-1.5 text-red-700" disabled={busy} onClick={() => onDelete(img)} aria-label="Delete image"><Trash2 size={16} /></button>
        </div>
      </div>
    </li>
  );
}

// Admin section of Settings: manage the About-page photo carousel (needs the admin session, like every admin action).
export default function GalleryManager() {
  const { notify } = useApp();
  const { publicView, saveGalleryImage, deleteGalleryImage, reorderGallery } = useShop();
  const images = publicView.gallery;
  const [busy, setBusy] = useState(false);
  const [newCap, setNewCap] = useState('');
  const [newFile, setNewFile] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const run = async (fn, okMsg) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); notify('success', okMsg); } catch (e) { notify('error', e.message || 'Something went wrong.'); } finally { setBusy(false); }
  };
  const add = () => run(async () => {
    if (!newFile) throw new Error('Choose an image first.');
    if (!newCap.trim()) throw new Error('Enter a caption for the image.');
    await saveGalleryImage({ caption: newCap.trim() }, newFile);
    setNewCap(''); setNewFile(null); setFormKey((k) => k + 1);
  }, 'Image added.');
  const move = (i, d) => {
    const ids = images.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    run(() => reorderGallery(ids), 'Order updated.');
  };
  const del = (img) => { if (window.confirm(`Delete this image ("${img.caption}") from the gallery?`)) run(() => deleteGalleryImage(img.id), 'Image deleted.'); };

  return (
    <section className="card space-y-4" aria-labelledby="gal-mgr">
      <div>
        <h2 id="gal-mgr" className="font-display text-xl font-bold">Manage About Gallery</h2>
        <p className="text-sm text-brown-700">
          {images.length} image{images.length === 1 ? '' : 's'} (up to {MAX_IMAGES}; {RECOMMENDED} or more recommended). Shown as a slideshow on the About page, in this order.{' '}
          {USE_DUMMY_DATA ? 'Demo mode: changes last only until you refresh the page.' : 'Pictures are stored in your Google Drive; the list and captions in the “About Gallery” sheet tab.'}
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-brown-200 bg-white p-3 sm:grid-cols-2">
        <h3 className="font-display text-lg font-bold sm:col-span-2">Add an image</h3>
        <Field label="Caption" id="gal-new-cap"><input id="gal-new-cap" className="input" maxLength={120} value={newCap} onChange={(e) => setNewCap(e.target.value)} placeholder="e.g. Our Tea Stall" /></Field>
        <div><p className="label">Image (JPG/PNG, up to {MAX_FILE_MB} MB)</p><FilePick key={formKey} id="gal-new-file" file={newFile} onChange={setNewFile} imagesOnly label="Choose image" /></div>
        <button type="button" className="btn-primary sm:col-span-2" onClick={add} disabled={busy || images.length >= MAX_IMAGES}>
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus size={18} />} Add image
        </button>
      </div>

      {!images.length
        ? <p className="rounded-xl border border-brown-200 bg-white p-4 text-center text-sm">No images yet. Visitors see “Photos coming soon” until you add some.</p>
        : <ul className="space-y-3">{images.map((img, i) => (
          <Row key={`${img.id}|${img.caption}|${img.url}`} img={img} index={i} total={images.length} busy={busy}
            onSaveCaption={(x, c) => run(() => saveGalleryImage({ id: x.id, caption: c }, null), 'Caption saved.')}
            onReplace={(x, c, f) => run(() => saveGalleryImage({ id: x.id, caption: c.trim() || x.caption }, f), 'Image replaced.')}
            onDelete={del} onMove={move} />))}</ul>}
    </section>
  );
}