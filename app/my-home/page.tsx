'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { createClient } from '@/lib/supabase/client';
import ReceiptOcr from '@/components/ReceiptOcr';

type ServiceRecord = { id: string; appliance_id: string; title: string; details: string; service_date: string; entry_type: string; technician_name: string | null };
type Appliance = {
  id: string; public_id: string; display_name: string; category: string;
  brand: string | null; model: string | null; serial_number: string | null;
  room: string | null; warranty_end: string | null; warranty_status: string;
  receipt_path: string | null; receipt_ocr_text: string | null; appliance_photo_path: string | null; created_at: string;
};

type ApplianceForm = {
  display_name: string; category: string; brand: string; model: string;
  serial_number: string; room: string; purchase_date: string; warranty_end: string;
};
const emptyForm: ApplianceForm = {
  display_name: '', category: 'Air Conditioner', brand: '', model: '',
  serial_number: '', room: '', purchase_date: '', warranty_end: ''
};

function warrantyLabel(date: string | null) {
  if (!date) return 'Warranty details not added';
  const [y, m, d] = date.split('-').map(Number);
  const end = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.ceil((end - today) / 86400000);
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`;
  if (days === 0) return 'Last day of saved warranty period';
  return `${days.toLocaleString('en-IN')} days remaining`;
}

export default function MyHomePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Appliance[]>([]);
  const [services, setServices] = useState<Record<string, ServiceRecord[]>>({});
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [show, setShow] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [appliancePhoto, setAppliancePhoto] = useState<File | null>(null);
  const [billText, setBillText] = useState('');
  const [origin, setOrigin] = useState('');
  const [receiptLinks, setReceiptLinks] = useState<Record<string, string>>({});
  const [expandedOcr, setExpandedOcr] = useState<string | null>(null);
  const [serviceTarget, setServiceTarget] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState({ title: '', details: '', service_date: '' });
  const [form, setForm] = useState<ApplianceForm>(emptyForm);

  const refresh = useCallback(async () => {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) { setError(userError.message); setLoading(false); return; }
    if (!user) { router.replace('/login'); return; }
    setEmail(user.email ?? '');
    const { data, error: listError } = await supabase.from('appliances')
      .select('id,public_id,display_name,category,brand,model,serial_number,room,warranty_end,warranty_status,receipt_path,receipt_ocr_text,appliance_photo_path,created_at')
      .order('created_at', { ascending: false });
    if (listError) setError(listError.message);
    else {
      const appliances = (data ?? []) as Appliance[];
      setRows(appliances);
      if (appliances.length) {
        const { data: serviceRows, error: serviceError } = await supabase.from('service_records')
          .select('id,appliance_id,title,details,service_date,entry_type,technician_name')
          .in('appliance_id', appliances.map(x => x.id)).order('service_date', { ascending: false });
        if (serviceError) setError(serviceError.message);
        else {
          const grouped: Record<string, ServiceRecord[]> = {};
          for (const record of (serviceRows ?? []) as ServiceRecord[]) (grouped[record.appliance_id] ||= []).push(record);
          setServices(grouped);
        }
      } else setServices({});
    }
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    setOrigin(window.location.origin);
    const now = new Date();
    const localDate = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    setServiceForm(s => ({ ...s, service_date: localDate }));
    void refresh();
  }, [refresh]);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    if (appliancePhoto && (appliancePhoto.size > 10 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(appliancePhoto.type))) {
      setError('Appliance photo must be a JPG, PNG or WebP image smaller than 10 MB.'); setBusy(false); return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); setBusy(false); return; }
    if (receiptFile && receiptFile.size > 10 * 1024 * 1024) {
      setError('The receipt must be smaller than 10 MB.'); setBusy(false); return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (receiptFile && !allowed.includes(receiptFile.type)) {
      setError('Upload a JPG, PNG, WebP image or PDF receipt.'); setBusy(false); return;
    }

    const { data: created, error: createError } = await supabase.from('appliances').insert({
      display_name: form.display_name.trim(), category: form.category,
      brand: form.brand.trim() || null, model: form.model.trim() || null,
      serial_number: form.serial_number.trim() || null, room: form.room.trim() || null,
      purchase_date: form.purchase_date || null, warranty_end: form.warranty_end || null,
      warranty_status: form.warranty_end ? (form.warranty_end >= new Date().toISOString().slice(0, 10) ? 'active' : 'expired') : 'unknown',
      warranty_evidence: 'unverified',
      receipt_ocr_text: billText.trim() || null
    }).select('id,public_id').single();

    if (createError || !created) {
      setError(createError?.message || 'Could not create the appliance record.'); setBusy(false); return;
    }

    let receiptMessage = '';
    if (appliancePhoto) {
      const photoPath = `${user.id}/${created.id}/appliance-${Date.now()}-${appliancePhoto.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80)}`;
      const { error: photoError } = await supabase.storage.from('appliance-documents').upload(photoPath, appliancePhoto, { contentType: appliancePhoto.type, upsert: false });
      if (photoError) receiptMessage += ` Appliance photo upload failed: ${photoError.message}`;
      else { const { error: photoPathError } = await supabase.from('appliances').update({ appliance_photo_path: photoPath }).eq('id', created.id); if (photoPathError) receiptMessage += ` Photo uploaded but its record link could not be saved: ${photoPathError.message}`; }
    }
    if (receiptFile) {
      const safeName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
      const path = `${user.id}/${created.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('appliance-documents').upload(path, receiptFile, { contentType: receiptFile.type, upsert: false });
      if (uploadError) {
        receiptMessage += ` Receipt upload failed: ${uploadError.message}`;
      } else {
        const { error: pathError } = await supabase.from('appliances').update({ receipt_path: path }).eq('id', created.id);
        receiptMessage += pathError ? ` Receipt uploaded privately, but its record link could not be saved: ${pathError.message}` : ' Receipt uploaded to your private documents.';
      }
    }

    setShow(false); setForm(emptyForm); setReceiptFile(null); setAppliancePhoto(null); setBillText('');
    await refresh();
    setNotice(`Appliance record created. Public QR is ready.${receiptMessage}`);
    setBusy(false);
  }

  async function addService(e: React.FormEvent, applianceId: string) {
    e.preventDefault(); setError(''); setNotice('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); return; }
    const { error: insertError } = await supabase.from('service_records').insert({
      appliance_id: applianceId, created_by: user.id, entry_type: 'owner',
      title: serviceForm.title, details: serviceForm.details, service_date: serviceForm.service_date
    });
    if (insertError) setError(insertError.message);
    else { setServiceTarget(null); setNotice('Service record saved.'); setServiceForm({ title: '', details: '', service_date: new Date().toISOString().slice(0, 10) }); await refresh(); }
  }

  async function viewReceipt(item: Appliance) {
    if (!item.receipt_path) return;
    const { data, error: signedError } = await supabase.storage.from('appliance-documents').createSignedUrl(item.receipt_path, 10 * 60);
    if (signedError || !data?.signedUrl) { setError(signedError?.message || 'Could not open the private receipt.'); return; }
    setReceiptLinks(prev => ({ ...prev, [item.id]: data.signedUrl }));
  }

  function applyOcrSuggestions() {
    const text = billText;
    if (!text.trim()) return;
    const brands = ['DAIKIN','LG','SAMSUNG','WHIRLPOOL','IFB','GODREJ','VOLTAS','HAIER','BOSCH','KENT','HAVELLS','PANASONIC','SONY','PHILIPS','CROMPTON'];
    const brand = brands.find(x => new RegExp('\\b' + x + '\\b', 'i').test(text));
    const model = (brand ? text.match(new RegExp('\\b' + brand + String.raw`\s*\/\s*([A-Z0-9][A-Z0-9\-/]{3,})`, 'i'))?.[1] : undefined) || text.match(/\bMODEL\s*(?:NO\.?|NUMBER|#)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]{3,})/i)?.[1];
    const serial = text.match(/\bSERIAL\s*(?:NO\.?|NUMBER|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]{3,})/i)?.[1];
    let purchaseDate = '';
    const ymd = text.match(/\b(20\d{2})[\/.\-](\d{1,2})[\/.\-](\d{1,2})\b/);
    const dmy = text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})\b/);
    if (ymd) purchaseDate = `${ymd[1]}-${ymd[2].padStart(2,'0')}-${ymd[3].padStart(2,'0')}`;
    else if (dmy) purchaseDate = `${dmy[3]}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
    else { const named = text.match(/\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[,. ]+((?:19|20)\d{2})\b/i); if (named) { const months: Record<string,string> = {jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'}; purchaseDate = `${named[3]}-${months[named[2].slice(0,3).toLowerCase()]}-${named[1].padStart(2,'0')}`; } }
    setForm(prev => ({ ...prev, ...(brand ? { brand } : {}), ...(model ? { model } : {}), ...(serial ? { serial_number: serial } : {}), ...(purchaseDate ? { purchase_date: purchaseDate } : {}) }));
    setNotice('Possible fields copied from OCR. Check every value against the original receipt before saving.');
  }

  async function signOut() { await supabase.auth.signOut(); router.push('/'); router.refresh(); }
  const publicBase = origin || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (loading) return <main style={page}>Loading your FixTag workspace…</main>;
  return <main style={page}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div><div style={eyebrow}>FIXTAG · YOUR PRIVATE WORKSPACE</div><h1 style={{ margin: '8px 0', fontSize: 32 }}>Your appliances</h1><p style={muted}>Every appliance has a story. FixTag remembers it.</p><small>{email}</small></div>
      <div style={{ display: 'flex', gap: 9 }}><button style={secondary} onClick={() => router.push('/')}>Demo account</button><button style={secondary} onClick={signOut}>Sign out</button></div>
    </header>

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', margin: '30px 0 14px' }}>
      <div><b>{rows.length} appliance records</b><p style={muted}>Your bills and detailed records stay private. Anyone scanning a QR can see only the appliance label and warranty countdown.</p></div>
      <button style={primary} onClick={() => { setShow(!show); setError(''); setNotice(''); }}>{show ? 'Close' : '＋ New appliance record'}</button>
    </div>
    {error && <p role="alert" style={messageError}>{error}</p>}
    {notice && <p role="status" style={messageSuccess}>{notice}</p>}

    {show && <form onSubmit={add} style={{ ...panel, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 12, marginBottom: 20 }}>
      <h2 style={{ gridColumn: '1/-1', margin: 0 }}>New appliance record</h2>
      <label style={fieldLabel}>Appliance name<input style={input} required placeholder="e.g. Living room AC" value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} /></label>
      <label style={fieldLabel}>Category<select style={input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{['Air Conditioner','Refrigerator','Washing Machine','Water Purifier','Geyser','Microwave','Television','Other'].map(x => <option key={x}>{x}</option>)}</select></label>
      {([['brand','Brand'],['model','Model number'],['serial_number','Serial number (private)'],['room','Room / location (private)']] as const).map(([key,label]) => <label key={key} style={fieldLabel}>{label}<input style={input} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}
      <label style={fieldLabel}>Purchase date<input style={input} type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} /></label>
      <label style={fieldLabel}>Warranty end date<input style={input} type="date" value={form.warranty_end} onChange={e => setForm({ ...form, warranty_end: e.target.value })} /></label>
      <label style={{ ...fieldLabel, gridColumn: '1/-1' }}>Appliance photo (optional)<input style={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setAppliancePhoto(e.target.files?.[0] ?? null)} /><small style={muted}>Stored privately with your appliance record. Maximum 10 MB.</small></label>
      <div style={{ gridColumn: '1/-1' }}>
        <ReceiptOcr onExtract={setBillText} onFileSelected={setReceiptFile} />
        {billText && <button type="button" style={secondary} onClick={applyOcrSuggestions}>Suggest brand / model / serial / purchase date from OCR</button>}
        <small style={muted}>The receipt is optional. OCR text and the original file are attached to this private record; verify the details yourself before saving.</small>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8, fontSize: 12 }}><a href="/demo-assets/sample-daikin-invoice.png" download style={link}>Download fictional Daikin receipt</a><a href="/demo-assets/sample-lg-washing-machine-invoice.png" download style={link}>Download fictional LG receipt</a><a href="/demo-assets/sample-daikin-ac.png" download style={link}>Download sample AC image</a><a href="/demo-assets/sample-washing-machine.png" download style={link}>Download sample washing-machine image</a></div>
      </div>
      <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><span style={muted}>Only the appliance label and warranty remaining appear on the public QR page.</span><button disabled={busy} style={primary}>{busy ? 'Saving record…' : 'Create appliance + save receipt'}</button></div>
    </form>}

    {rows.length === 0 ? <section style={panel}><h2>No appliances yet</h2><p style={muted}>Create your first record. FixTag will generate a public QR link automatically.</p></section> :
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(290px,1fr))', gap: 15 }}>
        {rows.map(item => {
          const qrUrl = `${publicBase}/r/${item.public_id}`;
          const itemServices = services[item.id] ?? [];
          return <article key={item.id} style={panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div><div style={eyebrow}>{item.category}</div><h2 style={{ margin: '8px 0' }}>{item.display_name}</h2><p style={muted}>{[item.brand, item.model].filter(Boolean).join(' · ') || 'Details not added'}</p></div>
              <a href={qrUrl} target="_blank" rel="noreferrer" title="Open public QR page"><QRCodeSVG value={qrUrl} size={92} /></a>
            </div>
            <p style={muted}>Warranty: <b>{warrantyLabel(item.warranty_end)}</b></p>
            <p style={{ ...muted, overflowWrap: 'anywhere' }}>Public QR: <a href={qrUrl} target="_blank" rel="noreferrer" style={link}>Open public appliance page</a></p>
            <p style={{ ...muted, fontSize: 12 }}>Serial number, room, bill and owner details are not visible on this QR page.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <button style={secondary} onClick={() => setServiceTarget(serviceTarget === item.id ? null : item.id)}>＋ Add service record</button>
              {item.appliance_photo_path && <button style={secondary} onClick={async () => { const { data, error: photoErr } = await supabase.storage.from('appliance-documents').createSignedUrl(item.appliance_photo_path!, 600); if (photoErr) setError(photoErr.message); else if (data?.signedUrl) setReceiptLinks(prev => ({ ...prev, [`photo-${item.id}`]: data.signedUrl })); }}>View private appliance photo</button>}
              {receiptLinks[`photo-${item.id}`] && <a href={receiptLinks[`photo-${item.id}`]} target="_blank" rel="noreferrer" style={link}>Open photo (10 min link)</a>}
              {item.receipt_path && <button style={secondary} onClick={() => viewReceipt(item)}>View private receipt</button>}
              {receiptLinks[item.id] && <a href={receiptLinks[item.id]} target="_blank" rel="noreferrer" style={link}>Open receipt (10 min link)</a>}
              {item.receipt_ocr_text && <button style={secondary} onClick={() => setExpandedOcr(expandedOcr === item.id ? null : item.id)}>{expandedOcr === item.id ? 'Hide OCR text' : 'View saved OCR text'}</button>}
            </div>
            {itemServices.length > 0 && <div style={{ marginTop: 14, borderTop: '1px solid #edf1ef', paddingTop: 12 }}><b style={{ fontSize: 13 }}>Service history</b>{itemServices.map(record => <div key={record.id} style={{ padding: '9px 0', borderBottom: '1px solid #f0f3f1' }}><b style={{ fontSize: 13 }}>{record.title}</b><div style={{ color: '#687a74', fontSize: 12 }}>{record.service_date} · {record.entry_type === 'technician' ? 'Technician' : 'Owner reported'}</div><p style={{ fontSize: 12, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{record.details}</p></div>)}</div>}
            {expandedOcr === item.id && item.receipt_ocr_text && <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#f5f8f6', padding: 12, borderRadius: 10, fontSize: 12 }}>{item.receipt_ocr_text}</pre>}
            {serviceTarget === item.id && <form onSubmit={e => addService(e, item.id)} style={{ display: 'grid', gap: 8, marginTop: 12 }}><input style={input} required placeholder="Service title" value={serviceForm.title} onChange={e => setServiceForm({ ...serviceForm, title: e.target.value })} /><textarea style={input} required placeholder="Work performed / notes" value={serviceForm.details} onChange={e => setServiceForm({ ...serviceForm, details: e.target.value })} /><input style={input} type="date" required value={serviceForm.service_date} onChange={e => setServiceForm({ ...serviceForm, service_date: e.target.value })} /><button style={primary}>Save service record</button></form>}
          </article>;
        })}
      </div>}
    <p style={{ ...muted, marginTop: 30, fontSize: 12 }}>Warranty remaining is calculated from the date saved by the owner. Uploading a receipt or using OCR does not prove authenticity or confirm manufacturer warranty coverage.</p>
  </main>;
}

const page: React.CSSProperties = { maxWidth: 1100, margin: '0 auto', padding: '42px 22px', fontFamily: 'Arial,sans-serif', color: '#173b36', lineHeight: 1.5 };
const panel: React.CSSProperties = { background: '#fff', padding: 20, border: '1px solid #e0eae5', borderRadius: 16 };
const eyebrow: React.CSSProperties = { fontSize: 11, letterSpacing: 1.8, color: '#168778', fontWeight: 800 };
const muted: React.CSSProperties = { color: '#687a74', fontSize: 13 };
const primary: React.CSSProperties = { padding: '11px 16px', border: 0, borderRadius: 10, background: '#147b6d', color: '#fff', fontWeight: 700, cursor: 'pointer' };
const secondary: React.CSSProperties = { padding: '10px 14px', border: '1px solid #dce7e2', borderRadius: 10, background: '#fff', color: '#31534b', cursor: 'pointer' };
const fieldLabel: React.CSSProperties = { display: 'grid', gap: 6, fontSize: 13, fontWeight: 700 };
const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: 11, border: '1px solid #dce7e2', borderRadius: 9 };
const link: React.CSSProperties = { color: '#147b6d', fontWeight: 700, textDecoration: 'none' };
const messageError: React.CSSProperties = { padding: 12, background: '#fff0ee', borderRadius: 10, color: '#a23b32' };
const messageSuccess: React.CSSProperties = { padding: 12, background: '#eef8f2', borderRadius: 10, color: '#285c47' };
