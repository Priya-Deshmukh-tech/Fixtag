'use client';
import { useState } from 'react';
import { createWorker } from 'tesseract.js';

type Props = {
  onExtract?: (text: string) => void;
  onFileSelected?: (file: File | null) => void;
};

/** OCR runs in the browser. The parent may separately upload the selected file to private storage. */
export default function ReceiptOcr({ onExtract, onFileSelected }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  function chooseFile(next: File | null) {
    setError(''); setText(''); setProgress(0); setFile(next); onFileSelected?.(next);
    if (next && next.size > 10 * 1024 * 1024) {
      setError('Please choose a file smaller than 10 MB.'); setFile(null); onFileSelected?.(null);
    } else if (next && !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(next.type)) {
      setError('Use a JPG, PNG, WebP image or PDF receipt.'); setFile(null); onFileSelected?.(null);
    }
  }

  async function run() {
    if (!file || file.type === 'application/pdf') return;
    setBusy(true); setError(''); setText('');
    let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
    try {
      worker = await createWorker('eng', 1, { logger: m => {
        if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100));
      }});
      const result = await worker.recognize(file);
      const extracted = result.data.text.trim();
      setText(extracted); onExtract?.(extracted);
      if (!extracted) setError('No readable text found. Try a clearer, well-lit image.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR failed. Try another image.');
    } finally {
      if (worker) await worker.terminate();
      setBusy(false);
    }
  }

  return <section style={{border:'1px solid #dce8e2',borderRadius:14,padding:16,display:'grid',gap:10}}>
    <b>Attach purchase receipt (optional)</b>
    <p style={{margin:0,color:'#687a74',fontSize:13,lineHeight:1.5}}>Choose a JPG, PNG, WebP image or PDF. Images can be read using local OCR in your browser. In a signed-in account, the selected original file is uploaded to your private FixTag documents.</p>
    <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e => chooseFile(e.target.files?.[0] ?? null)} />
    {file && <small style={{color:'#31534b'}}>Selected: {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</small>}
    {file?.type === 'application/pdf' && <small style={{color:'#8a5a16'}}>PDF selected. It will be stored privately, but browser OCR currently reads images only.</small>}
    <button type="button" disabled={!file || file.type === 'application/pdf' || busy} onClick={run} style={{padding:11,border:0,borderRadius:9,background:'#147b6d',color:'#fff',fontWeight:700,opacity:(!file || file.type === 'application/pdf' || busy) ? .55 : 1}}>{busy ? `Reading… ${progress}%` : 'Extract text from receipt'}</button>
    {error && <p role="alert" style={{color:'#a23b32',margin:0}}>{error}</p>}
    {text && <><label style={{fontSize:13,fontWeight:700}}>Extracted text — review and correct it before saving<textarea value={text} onChange={e => {setText(e.target.value);onExtract?.(e.target.value)}} rows={7} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:7,padding:10,border:'1px solid #dce8e2',borderRadius:8}} /></label><small style={{color:'#687a74'}}>OCR can misread text. It does not prove that an invoice is genuine or that warranty coverage is valid.</small></>}
  </section>;
}
