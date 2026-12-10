import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
export const runtime = 'nodejs';
const owner=process.env.GH_OWNER!, repo=process.env.GH_REPO!, token=process.env.GH_TOKEN!;
const headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
function config(){if(!owner||!repo||!token)throw new Error('Isi GH_OWNER, GH_TOKEN, dan GH_REPO di environment Vercel.')}
export async function POST(req:NextRequest){
 try{
  config();const form=await req.formData();const file=form.get('file');
  if(!(file instanceof File)||!file.name.toLowerCase().endsWith('.zip'))return NextResponse.json({error:'Upload harus berupa file ZIP.'},{status:400});
  if(file.size>90*1024*1024)return NextResponse.json({error:'Ukuran ZIP maksimal 90 MB.'},{status:413});
  const buildId=randomUUID().slice(0,8);const path=`alyz-uploads/${buildId}.zip`;
  const bytes=Buffer.from(await file.arrayBuffer());const content=bytes.toString('base64');
  const put=await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`,{method:'PUT',headers,body:JSON.stringify({message:`ALYZ BUILD upload ${buildId}`,content})});
  const putData=await put.json();if(!put.ok)throw new Error(putData.message||'Gagal upload ZIP ke GitHub.');
  const dispatch=await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/build.yml/dispatches`,{method:'POST',headers,body:JSON.stringify({ref:'main',inputs:{build_id:buildId,zip_path:path}})});
  if(!dispatch.ok)throw new Error(`Gagal menjalankan workflow: ${dispatch.status} ${await dispatch.text()}`);
  return NextResponse.json({buildId,status:'queued',runUrl:`https://github.com/${owner}/${repo}/actions`});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Internal server error'},{status:500})}
}
export async function GET(req:NextRequest){
 try{
  config();const buildId=req.nextUrl.searchParams.get('buildId');if(!buildId)return NextResponse.json({error:'buildId wajib diisi'},{status:400});
  const runsRes=await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=20`,{headers,cache:'no-store'});
  const runsData=await runsRes.json();if(!runsRes.ok)throw new Error(runsData.message||'Tidak bisa membaca workflow runs.');
  const run=runsData.workflow_runs?.find((r:any)=>r.display_title?.includes(buildId)||r.name?.includes(buildId));
  if(!run)return NextResponse.json({buildId,status:'queued',logs:'Menunggu workflow run terdeteksi...'});
  const jobsRes=await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs/${run.id}/jobs`,{headers,cache:'no-store'});
  const jobsData=await jobsRes.json();const jobs=jobsData.jobs||[];
  const logs=jobs.map((j:any)=>`## ${j.name} — ${j.status}${j.conclusion?` / ${j.conclusion}`:''}\n`+(j.steps||[]).map((s:any)=>`${s.name}: ${s.status}${s.conclusion?` (${s.conclusion})`:''}`).join('\n')).join('\n\n');
  return NextResponse.json({buildId,status:run.status==='completed'?(run.conclusion||'completed'):run.status,runUrl:run.html_url,logs:logs||'Workflow sedang menyiapkan job...'});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Internal server error'},{status:500})}
}
