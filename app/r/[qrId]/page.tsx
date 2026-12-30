import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

type PublicAppliance = {
  public_id: string;
  display_name: string;
  category: string;
  warranty_remaining_days: number | null;
};

function warrantyRemaining(days: number | null) {
  if (days === null || days === undefined) return { title: 'Warranty details not added', detail: 'The owner has not added a warranty end date yet.', expired: false };
  if (days < 0) return { title: 'Warranty period has ended', detail: `Ended ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago.`, expired: true };
  if (days === 0) return { title: 'Last day of the saved warranty period', detail: 'The saved warranty period ends today.', expired: false };
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  const remainingDays = days - years * 365 - months * 30;
  const parts = [years ? `${years} year${years === 1 ? '' : 's'}` : '', months ? `${months} month${months === 1 ? '' : 's'}` : '', remainingDays ? `${remainingDays} day${remainingDays === 1 ? '' : 's'}` : ''].filter(Boolean);
  return { title: `${days.toLocaleString('en-IN')} days remaining`, detail: `${parts.join(', ')} left based on the warranty date entered by the owner.`, expired: false };
}

export default async function PublicAppliancePage({ params }: { params: Promise<{ qrId: string }> }) {
  const { qrId } = await params;
  const valid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(qrId);
  if (!valid) return <main style={wrap}><h1>Invalid FixTag QR</h1><p>This QR link is not valid.</p></main>;

  let record: PublicAppliance | null = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_appliance_qr', { p_public_id: qrId });
    if (!error && Array.isArray(data) && data.length > 0) record = data[0] as PublicAppliance;
  } catch { /* Show the friendly not-found/configuration state below. */ }

  if (!record) return <main style={wrap}>
    <p style={eyebrow}>FIXTAG · APPLIANCE PASSPORT</p><h1>We couldn’t find this appliance</h1>
    <p>This QR may not be registered or may have been deactivated. Please check the link with the appliance owner.</p>
    <Link href="/" style={link}>Visit FixTag</Link>
  </main>;

  const warranty = warrantyRemaining(record.warranty_remaining_days);
  return <main style={wrap}>
    <div style={brandRow}><div style={mark}>F</div><div><b>FixTag</b><small>APPLIANCE PASSPORT</small></div></div>
    <p style={eyebrow}>PUBLIC APPLIANCE VIEW</p>
    <h1>{record.display_name}</h1>
    <p style={subtitle}>{record.category}</p>
    <section style={warrantyCard}>
      <span style={{fontSize:12,fontWeight:800,letterSpacing:1.2,color:'#51736b'}}>WARRANTY REMAINING</span>
      <div style={{fontSize:25,fontWeight:800,color:warranty.expired ? '#a33c34' : '#13776a',marginTop:9}}>{warranty.title}</div>
      <p style={{margin:'8px 0 0',color:'#526c65',fontSize:14,lineHeight:1.5}}>{warranty.detail}</p>
    </section>
    <p style={note}>This public QR page does not require sign-in. It shows only the appliance label, category and warranty countdown. The remaining-time value is calculated from the warranty date entered by the owner and has not been independently verified by FixTag or the manufacturer.</p>
    <footer style={footer}>Every appliance has a story. FixTag remembers it.</footer>
  </main>;
}

const wrap: React.CSSProperties = { maxWidth: 620, margin: '5vh auto', padding: '28px 22px', fontFamily: 'Arial,sans-serif', color: '#173b36', lineHeight: 1.6 };
const eyebrow: React.CSSProperties = { marginTop: 35, color: '#168778', fontWeight: 800, fontSize: 11, letterSpacing: 1.8 };
const link: React.CSSProperties = { color: '#147b6d', fontWeight: 700 };
const brandRow: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10 };
const mark: React.CSSProperties = { width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: 11, color: 'white', background: '#147b6d', fontWeight: 900, fontSize: 20 };
const subtitle: React.CSSProperties = { color: '#61766f', marginTop: -6 };
const warrantyCard: React.CSSProperties = { padding: 22, marginTop: 26, background: '#f0f8f4', border: '1px solid #d7eae1', borderRadius: 18 };
const note: React.CSSProperties = { color: '#70817b', fontSize: 12, marginTop: 20, lineHeight: 1.6 };
const footer: React.CSSProperties = { marginTop: 42, paddingTop: 20, borderTop: '1px solid #e2ebe6', color: '#688078', fontSize: 13 };
