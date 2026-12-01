import { NextRequest, NextResponse } from 'next/server';

const SLUG_SEGMENT = /^[A-Za-z0-9_.-]{1,100}$/;

function githubHeaders(userToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Reposcope-App',
  };
  const token = userToken?.trim() || process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const owner = searchParams.get('owner') ?? '';
  const name = searchParams.get('name') ?? '';
  const kind = searchParams.get('kind') ?? 'repo';
  const branch = searchParams.get('branch') ?? 'main';
  const filePath = searchParams.get('path') ?? '';

  if (!SLUG_SEGMENT.test(owner) || !SLUG_SEGMENT.test(name)) {
    return NextResponse.json({ error: 'Invalid repository owner or name.' }, { status: 400 });
  }

  const headers = githubHeaders(req.headers.get('x-github-token'));
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

  let targetUrl = base;
  if (kind === 'tree') {
    targetUrl = `${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
  } else if (kind === 'languages') {
    targetUrl = `${base}/languages`;
  } else if (kind === 'commits') {
    targetUrl = `${base}/commits?per_page=8`;
  } else if (kind === 'readme') {
    targetUrl = `${base}/readme`;
  } else if (kind === 'file') {
    if (!filePath || filePath.includes('..')) {
      return NextResponse.json({ error: 'Invalid file path.' }, { status: 400 });
    }
    const encodedPath = filePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    targetUrl = `${base}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  }

  try {
    const res = await fetch(targetUrl, {
      headers,
      next: { revalidate: 120 },
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream GitHub request failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
