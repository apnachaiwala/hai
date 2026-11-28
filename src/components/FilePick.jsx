import { useEffect, useMemo } from 'react';
import { Upload, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MAX_FILE_MB, ALLOWED_TYPES } from '../config';

export default function FilePick({ id, file, onChange, imagesOnly = false, label = 'Choose file' }) {
  const { notify } = useApp();
  const types = imagesOnly ? ALLOWED_TYPES.filter((t) => t.startsWith('image/')) : ALLOWED_TYPES;
  const preview = useMemo(() => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const pick = (e) => {
    const x = e.target.files[0];
    if (!x) return onChange(null);
    if (!types.includes(x.type)) { notify('error', imagesOnly ? 'Use a JPG or PNG image.' : 'Use a JPG, PNG or PDF file.'); e.target.value = ''; return; }
    if (x.size > MAX_FILE_MB * 1024 * 1024) { notify('error', `File is too big. Maximum is ${MAX_FILE_MB} MB.`); e.target.value = ''; return; }
    onChange(x);
  };
  return (
    <div>
      <label htmlFor={id} className="btn-ghost cursor-pointer"><Upload size={18} /> {file ? 'Change file' : label}</label>
      <input id={id} type="file" accept={imagesOnly ? '.jpg,.jpeg,.png' : '.jpg,.jpeg,.png,.pdf'} className="sr-only" onChange={pick} />
      {file && (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-brown-200 bg-white p-2">
          {preview ? <img src={preview} alt="Preview" className="h-16 w-16 rounded-lg object-cover" /> : <FileText size={36} className="text-tea-500" />}
          <p className="break-all text-sm">{file.name}</p>
        </div>
      )}
    </div>
  );
}
