'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode,setMode] = useState<'login'|'signup'>('login');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [name,setName] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const supabase = createClient();
      if(mode==='signup') {
        const {data,error} = await supabase.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${window.location.origin}/my-home`}});
        if(error) throw error;
        setMessage(data.session ? 'Account created. Opening your workspace…' : 'Account created. Check your email to confirm your address, then sign in.');
        if(data.session) router.push('/my-home');
      } else {
        const {error} = await supabase.auth.signInWithPassword({email,password});
        if(error) throw error;
        router.push('/my-home'); router.refresh();
      }
    } catch(err) { setMessage(err instanceof Error ? err.message : 'Something went wrong. Check your Supabase setup.'); }
    finally { setBusy(false); }
  }
  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#f4f8f6'}}><section style={{width:'min(440px,100%)',background:'#fff',padding:32,borderRadius:24,boxShadow:'0 15px 55px #163d3512'}}>
    <Link href="/" style={{color:'#147b6d',fontWeight:800,textDecoration:'none'}}>← FixTag</Link>
    <p style={{fontSize:12,letterSpacing:2,color:'#168778',fontWeight:800,marginTop:28}}>YOUR APPLIANCE PASSPORT</p>
    <h1 style={{fontSize:32,color:'#173b36',margin:'8px 0'}}>{mode==='login'?'Welcome back':'Create your account'}</h1>
    <p style={{color:'#657873',lineHeight:1.6}}>Every appliance has a story. FixTag remembers it.</p>
    <form onSubmit={submit} style={{display:'grid',gap:14,marginTop:24}}>
      {mode==='signup'&&<label style={label}>Full name<input style={field} required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
      <label style={label}>Email<input style={field} type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
      <label style={label}>Password<input style={field} type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'}/></label>
      <button disabled={busy} style={{padding:14,border:0,borderRadius:12,background:'#147b6d',color:'white',fontWeight:700,cursor:'pointer'}}>{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</button>
    </form>
    {message&&<p role="status" style={{padding:12,background:'#eef7f3',borderRadius:10,color:'#28584e',lineHeight:1.5}}>{message}</p>}
    <p style={{color:'#667873',fontSize:14,marginTop:20}}>{mode==='login'?"New to FixTag? ":'Already have an account? '}<button onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('')}} style={{border:0,background:'none',color:'#147b6d',fontWeight:700,cursor:'pointer'}}>{mode==='login'?'Create an account':'Sign in'}</button></p>
    <p style={{fontSize:12,color:'#87938f',lineHeight:1.5}}>Demo account remains available from the demo entry point. Real accounts use FixTag’s Supabase project; customers do not need their own Supabase keys.</p>
  </section></main>;
}
const label:React.CSSProperties={display:'grid',gap:7,color:'#344d47',fontSize:13,fontWeight:700};
const field:React.CSSProperties={width:'100%',boxSizing:'border-box',padding:13,border:'1px solid #dce7e2',borderRadius:10,fontSize:15,outlineColor:'#168778'};
