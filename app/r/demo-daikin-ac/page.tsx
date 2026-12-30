import Link from 'next/link';
export default function DemoQrPage(){
  const end = Date.UTC(2028, 3, 14); const now = new Date(); const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.ceil((end-today)/86400000));
  const years=Math.floor(days/365), months=Math.floor((days%365)/30), rem=days-years*365-months*30;
  const remaining=[years?`${years} year${years===1?'':'s'}`:'',months?`${months} month${months===1?'':'s'}`:'',rem?`${rem} day${rem===1?'':'s'}`:''].filter(Boolean).join(', ');
  return <main style={{maxWidth:620,margin:'5vh auto',padding:'28px 22px',fontFamily:'Arial,sans-serif',color:'#173b36',lineHeight:1.6}}>
    <div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:36,height:36,display:'grid',placeItems:'center',borderRadius:11,color:'#fff',background:'#147b6d',fontWeight:900,fontSize:20}}>F</div><div><b>FixTag</b><div style={{fontSize:10,letterSpacing:1.3,color:'#668079'}}>APPLIANCE PASSPORT</div></div></div>
    <p style={{color:'#168778',fontWeight:800,letterSpacing:1.5,fontSize:11,marginTop:34}}>PUBLIC APPLIANCE VIEW · DEMO</p><h1>Living Room AC</h1><p style={{color:'#61766f'}}>Air Conditioner</p>
    <section style={{padding:22,background:'#f0f8f4',border:'1px solid #d7eae1',borderRadius:18,marginTop:25}}><span style={{fontSize:12,fontWeight:800,letterSpacing:1.2,color:'#51736b'}}>WARRANTY REMAINING</span><div style={{fontSize:25,fontWeight:800,color:'#13776a',marginTop:9}}>{days.toLocaleString('en-IN')} days remaining</div><p style={{margin:'8px 0 0',color:'#526c65',fontSize:14}}>{remaining} left, based on the fictional demo end date.</p></section>
    <p style={{fontSize:12,color:'#70817b',marginTop:20}}>This public QR page does not require sign-in. It shows only the appliance label, category and warranty remaining. Demo details are fictional; real warranty coverage is not verified.</p>
    <p style={{marginTop:40,paddingTop:20,borderTop:'1px solid #e2ebe6',fontSize:13,color:'#688078'}}>Every appliance has a story. FixTag remembers it.</p><Link href="/demo-lab" style={{color:'#147b6d',fontWeight:700}}>← Back to demo lab</Link>
  </main>;
}
