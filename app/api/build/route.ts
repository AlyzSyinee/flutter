import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';

export const runtime = 'nodejs';
export const maxDuration = 60;

const owner = process.env.GH_OWNER;
const repo = process.env.GH_REPO;
const token = process.env.GH_TOKEN;

function ghHeaders() {
  if (!owner || !repo || !token) throw new Error('Environment belum lengkap. Isi GH_OWNER, GH_TOKEN, dan GH_REPO di Vercel.');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

async function readGitHub(res: Response) {
  const raw = await res.text();
  let data: any;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error(`GitHub mengirim respons non-JSON (HTTP ${res.status}): ${raw.slice(0, 500)}`); }
  if (!res.ok) throw new Error(data.message || `GitHub API gagal (HTTP ${res.status}).`);
  return data;
}

function validBuildId(value: string) {
  return /^[a-f0-9-]{8,40}$/i.test(value);
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return NextResponse.json({ error: `Frontend/API belum satu versi. Endpoint ini menerima application/json, tetapi menerima: ${contentType || 'tanpa Content-Type'}. Deploy ulang seluruh project dari ZIP versi JSON CHUNK V2.` }, { status: 415 });
    }
    const headers = ghHeaders();
    const body = await req.json();
    const action = body.action;

    if (action === 'chunk') {
      const { buildId, index, total, chunkBase64 } = body;
      if (typeof buildId !== 'string' || !validBuildId(buildId)) throw new Error('Build ID tidak valid.');
      if (!Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > 100 || index < 0 || index >= total) throw new Error('Nomor chunk tidak valid.');
      if (typeof chunkBase64 !== 'string' || chunkBase64.length > 3_000_000) throw new Error('Ukuran chunk tidak valid.');
      const path = `alyz-uploads/${buildId}/part-${String(index).padStart(4, '0')}.bin`;
      const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `ALYZ BUILD ${buildId}: upload part ${index + 1}/${total}`,
          content: chunkBase64,
          branch: 'main',
        }),
        cache: 'no-store',
      });
      await readGitHub(res);
      return NextResponse.json({ ok: true, index, total });
    }

    if (action === 'start') {
      const { buildId, total } = body;
      if (typeof buildId !== 'string' || !validBuildId(buildId)) throw new Error('Build ID tidak valid.');
      if (!Number.isInteger(total) || total < 1 || total > 100) throw new Error('Jumlah chunk tidak valid.');
      const dispatch = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/build.yml/dispatches`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ref: 'main', inputs: { build_id: buildId, upload_dir: `alyz-uploads/${buildId}`, total_chunks: String(total) } }),
        cache: 'no-store',
      });
      if (!dispatch.ok) await readGitHub(dispatch);
      return NextResponse.json({ buildId, status: 'queued', runUrl: `https://github.com/${owner}/${repo}/actions` });
    }

    throw new Error('Action API tidak dikenal.');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const headers = ghHeaders();
    const buildId = req.nextUrl.searchParams.get('buildId');
    if (!buildId || !validBuildId(buildId)) return NextResponse.json({ error: 'buildId tidak valid.' }, { status: 400 });

    const runsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=30`, { headers, cache: 'no-store' });
    const runsData = await readGitHub(runsRes);
    const run = runsData.workflow_runs?.find((item: any) =>
      item.display_title?.includes(buildId) || item.name?.includes(buildId)
    );

    if (!run) return NextResponse.json({ buildId, status: 'queued', logs: 'Menunggu workflow run terdeteksi...' });

    const jobsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs/${run.id}/jobs`, { headers, cache: 'no-store' });
    const jobsData = await readGitHub(jobsRes);
    const logs = (jobsData.jobs || []).map((job: any) =>
      `## ${job.name} — ${job.status}${job.conclusion ? ` / ${job.conclusion}` : ''}\n` +
      (job.steps || []).map((step: any) => `${step.name}: ${step.status}${step.conclusion ? ` (${step.conclusion})` : ''}`).join('\n')
    ).join('\n\n');

    return NextResponse.json({
      buildId,
      status: run.status === 'completed' ? (run.conclusion || 'completed') : run.status,
      runUrl: run.html_url,
      logs: logs || 'Workflow sedang menyiapkan job...',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
