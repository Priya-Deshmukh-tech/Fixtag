import Link from 'next/link';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function single(value: string | string[] | undefined, fallback = '') {
  return (Array.isArray(value) ? value[0] : value || fallback).slice(0, 90);
}
function warrantyRemaining(rawDays: string) {
  if (!/^-?\d+$/.test(rawDays)) return { title: 'Warranty details not added', detail: 'The demo record has no warranty end date.', expired: false };
  const days = Number(rawDays);
  if (days < 0) return { title: 'Warranty period has ended', detail: `Ended ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago.`, expired: true };
  if (!days) return { title: 'Last day of saved warranty period', detail: 'The saved end date is today.', expired: false };
  return { title: `${days.toLocaleString('en-IN')} days remaining`, detail: 'Calculated from the demo end date supplied by the demo record.', expired: false };
}
export default async function DemoRecordPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const name = single(params.name, 'Demo appliance');
  const category = single(params.category, 'Appliance');
  const warranty = warrantyRemaining(single(params.remainingDays));
  return <main style={{ maxWidth: 620, margin: '5vh auto', padding: '28px 22px', fontFamily: 'Arial,sans-serif', color: '#173b36', lineHeight: 1.6 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div style={{ width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: 11, color: '#fff', background: '#147b6d', fontWeight: 900, fontSize: 20 }}>F</div><div><b>FixTag</b><div style={{ fontSize: 10, letterSpacing: 1.3, color: '#668079' }}>APPLIANCE PASSPORT</div></div></div>
    <p style={{ color: '#168778', fontWeight: 800, letterSpacing: 1.5, fontSize: 11, marginTop: 34 }}>PUBLIC APPLIANCE VIEW · DEMO</p>
    <h1>{name}</h1><p style={{ color: '#61766f' }}>{category}</p>
    <section style={{ padding: 22, background: '#f0f8f4', border: '1px solid #d7eae1', borderRadius: 18, marginTop: 25 }}>
      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, color: '#51736b' }}>WARRANTY REMAINING</span>
      <div style={{ fontSize: 25, fontWeight: 800, color: warranty.expired ? '#a33c34' : '#13776a', marginTop: 9 }}>{warranty.title}</div>
      <p style={{ margin: '8px 0 0', color: '#526c65', fontSize: 14 }}>{warranty.detail}</p>
    </section>
    <p style={{ fontSize: 12, color: '#70817b', marginTop: 20 }}>This demo QR page does not require sign-in. It shows only the appliance label, category and warranty remaining. Demo QR contains a remaining-days snapshot, not the original end date or a permanent database record. Real customer QR codes use FixTag’s Supabase-backed public appliance route.</p>
    <p style={{ marginTop: 40, paddingTop: 20, borderTop: '1px solid #e2ebe6', fontSize: 13, color: '#688078' }}>Every appliance has a story. FixTag remembers it.</p>
    <Link href="/" style={{ color: '#147b6d', fontWeight: 700 }}>← Back to FixTag demo</Link>
  </main>;
}
