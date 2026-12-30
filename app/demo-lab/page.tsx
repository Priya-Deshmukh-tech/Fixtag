'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import ReceiptOcr from '@/components/ReceiptOcr';

export default function DemoLabPage(){
 const [origin,setOrigin]=useState('');
 useEffect(()=>setOrigin(window.location.origin),[]);
 const qrUrl=origin ? `${origin}/r/demo-daikin-ac` : 'http://localhost:3000/r/demo-daikin-ac';
 return <main style={{maxWidth:1050,margin:'0 auto',padding:'32px 20px',fontFamily:'Arial,sans-serif',color:'#173b36',lineHeight:1.55}}>
  <Link href="/" style={{color:'#147b6d',fontWeight:700,textDecoration:'none'}}>← Back to FixTag demo</Link>
  <header style={{margin:'24px 0'}}><div style={{fontSize:12,letterSpacing:2,color:'#168778',fontWeight:800}}>FIXTAG · HANDS-ON DEMO LAB</div><h1 style={{fontSize:34,margin:'8px 0'}}>Try OCR and scan a real demo QR</h1><p style={{color:'#687a74'}}>Upload a sample bill, extract its text in your browser, then scan the QR to open a public appliance passport.</p></header>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:20,alignItems:'start'}}>
   <section style={card}><h2 style={{marginTop:0}}>1. Try receipt OCR</h2><p style={muted}>The sample invoice is fictional and marked DEMO ONLY. Download it, then select it below. You can also upload your own JPG, PNG or WebP image.</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}><a href="/demo-assets/sample-daikin-invoice.png" download style={button}>Download Daikin sample receipt</a><a href="/demo-assets/sample-lg-washing-machine-invoice.png" download style={{...button,background:"#365e78"}}>Download LG sample receipt</a></div><img src="/demo-assets/sample-daikin-invoice.png" alt="Fictional Daikin sample invoice marked demo only" style={{width:"100%",maxWidth:360,display:"block",margin:"16px auto 0",border:"1px solid #e1e9e4",borderRadius:10}}/>
    <div style={{marginTop:16}}><ReceiptOcr/></div>
    <p style={{...muted,fontSize:12}}>OCR runs locally in your browser. The selected image is not uploaded to Supabase by this OCR tool. Text recognition can make mistakes; review the result.</p>
   </section>
   <section style={card}><h2 style={{marginTop:0}}>2. Scan the demo QR</h2><div style={{background:'#f3f8f5',padding:20,borderRadius:14,textAlign:'center'}}><QRCodeSVG value={qrUrl} size={220} level="H" includeMargin/><h3 style={{marginBottom:4}}>Daikin Living Room AC</h3><p style={{...muted,marginTop:0}}>FixTag public appliance passport</p></div><p style={{fontSize:13,overflowWrap:'anywhere'}}><b>QR destination:</b> {qrUrl}</p><a href="/r/demo-daikin-ac" style={button}>Open QR destination on this device</a><div style={{marginTop:16,padding:12,background:'#fff7e9',borderRadius:10,color:'#78521d',fontSize:13}}><b>Scanning with your phone:</b> both devices must be on the same Wi-Fi. Start Next.js with <code>npm run dev -- -H 0.0.0.0</code>, open the site on your laptop using its local IP address, then regenerate/refresh this page and scan the QR. A localhost QR only opens on the device that owns localhost.</div></section>
  </div>
  <section style={{...card,marginTop:20}}><h2 style={{marginTop:0}}>3. Demo appliance image and details</h2><div style={{display:'flex',gap:18,alignItems:'center',flexWrap:'wrap'}}><img src="/demo-assets/daikin-ac-demo.svg" alt="Illustrative FixTag sample air conditioner" style={{width:190,maxWidth:"100%",borderRadius:14}}/><div><h3 style={{margin:'0 0 6px'}}>Daikin Split AC · FTKM50U</h3><p style={muted}><a href="/demo-assets/sample-daikin-ac.png" download>Download sample AC image</a> · <a href="/demo-assets/sample-washing-machine.png" download>Download sample washing-machine image</a></p><p style={muted}>Serial: DK25048721 · Living Room</p><p style={muted}>Purchase date: 15 April 2025 · Demo warranty end: 14 April 2028</p><span style={{display:'inline-block',padding:'5px 10px',borderRadius:20,background:'#e7f5ec',color:'#287b56',fontSize:12,fontWeight:700}}>Sample data · not a real appliance</span></div></div></section>
 </main>
}
const card:React.CSSProperties={background:'#fff',border:'1px solid #dce8e2',borderRadius:18,padding:20,boxShadow:'0 8px 25px #173b3608'};
const muted:React.CSSProperties={color:'#687a74',fontSize:13,lineHeight:1.55};
const button:React.CSSProperties={display:'inline-block',padding:'10px 14px',borderRadius:9,background:'#147b6d',color:'#fff',fontWeight:700,fontSize:13,textDecoration:'none'};
