'use client';
import { useEffect, useRef, useState } from 'react';
import { Terminal, UploadCloud, Hammer, Github, CheckCircle2 } from 'lucide-react';

type BuildState = { buildId:string; status:string; runUrl?:string; logs?:string; error?:string };
export default function Home(){
 const [file,setFile]=useState<File|null>(null),[key,setKey]=useState(''),[state,setState]=useState<BuildState|null>(null),[busy,setBusy]=useState(false);
 const timer=useRef<ReturnType<typeof setInterval>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearInterval(timer.current)},[]);
 async function start(){
  if(!file){alert('Pilih file ZIP terlebih dahulu.');return}
  setBusy(true);setState(null);
  try{
   const form=new FormData();form.append('file',file);form.append('accessKey',key);
   const up=await fetch('/api/build',{method:'POST',body:form});
   const data=await up.json();if(!up.ok)throw new Error(data.error||'Build gagal dimulai');
   setState(data);
   if(timer.current)clearInterval(timer.current);
   timer.current=setInterval(async()=>{
    try{const r=await fetch('/api/build?buildId='+encodeURIComponent(data.buildId));const d=await r.json();setState(d);if(['completed','failure','cancelled','timed_out','action_required'].includes(d.status)){if(timer.current)clearInterval(timer.current);setBusy(false)}}
    catch{}
   },5000);
  }catch(e){setState({buildId:'',status:'error',error:e instanceof Error?e.message:'Terjadi kesalahan'});setBusy(false)}
 }
 return <main>
  <header className="top"><div className="brand">ALYZ<span style={{color:'#829d00'}}>.</span>BUILD</div><div className="pill">FLUTTER APK BUILDER</div></header>
  <h1>SHIP YOUR<br/>NEXT BUILD.</h1><p className="sub">Upload project Flutter kamu. GitHub Actions akan mengompilasi APK dan menampilkan log build langsung di sini.</p>
  <section className="panel">
   <div className="row"><UploadCloud size={22}/><strong>PROJECT SOURCE</strong></div>
   <div className="drop"><strong>{file?file.name:'Drop ZIP project di sini'}</strong><div className="meta">Pilih arsip .zip yang berisi pubspec.yaml</div><input type="file" accept=".zip,application/zip" onChange={e=>setFile(e.target.files?.[0]||null)}/></div>
   <label>Build access key (jika diaktifkan)</label><input type="text" value={key} onChange={e=>setKey(e.target.value)} placeholder="Kosongkan jika tidak digunakan"/>
   <button onClick={start} disabled={busy||!file}><Hammer size={16} style={{verticalAlign:'middle',marginRight:8}}/>{busy?'BUILD SEDANG BERJALAN':'START BUILD'}</button>
   <div className="meta">Build diproses oleh GitHub Actions pada repository runner kamu.</div>
  </section>
  {state&&<section className="panel">
   <div className="row"><Terminal size={20}/><strong>BUILD CONSOLE</strong></div>
   <div className="status">{state.status?.toUpperCase()}</div>
   {state.error&&<p className="error">{state.error}</p>}
   {state.runUrl&&<p><a className="link" href={state.runUrl} target="_blank" rel="noreferrer"><Github size={15} style={{verticalAlign:'middle'}}/> Open GitHub Actions</a></p>}
   <pre className="logs">{state.logs||'Menunggu GitHub Actions memulai job...'}</pre>
   {state.status==='completed'&&<p><CheckCircle2 size={16} style={{verticalAlign:'middle'}}/> Build selesai. Buka GitHub Actions untuk mengunduh artifact APK.</p>}
  </section>}
 </main>
}
