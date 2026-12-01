const KV_STATE_KEY = 'ctuhg:connect:shared_state:v1';

interface KvCredentials {
  url: string;
  token: string;
}

function getKvCredentials(): KvCredentials | null {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

async function kvGet(creds: KvCredentials, key: string): Promise<string | null> {
  const res = await fetch(`${creds.url}/get/${encodeURIComponent(key)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${creds.token}`,
    },
  });
  if (!res.ok) {
    throw new Error(`KV GET failed (${res.status})`);
  }
  const data = (await res.json()) as { result?: string | null };
  return data.result ?? null;
}

async function kvSet(
  creds: KvCredentials,
  key: string,
  value: string
): Promise<void> {
  const res = await fetch(`${creds.url}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(value),
  });
  if (!res.ok) {
    throw new Error(`KV SET failed (${res.status})`);
  }
}

export async function GET(): Promise<Response> {
  const creds = getKvCredentials();
  if (!creds) {
    return new Response(
      JSON.stringify({
        ok: true,
        cloudSyncEnabled: false,
        state: null,
        message: 'Vercel KV / Upstash Redis chưa được gắn biến môi trường.',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  try {
    const raw = await kvGet(creds, KV_STATE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return new Response(
      JSON.stringify({
        ok: true,
        cloudSyncEnabled: true,
        state: parsed,
        syncedAt: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        cloudSyncEnabled: true,
        error: err instanceof Error ? err.message : 'Lỗi đọc Vercel KV',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const creds = getKvCredentials();
  if (!creds) {
    return new Response(
      JSON.stringify({
        ok: true,
        cloudSyncEnabled: false,
        saved: false,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    // Enforce server-side payload cap & rational retention limits
    const carpools = Array.isArray(body.carpools) ? body.carpools.slice(0, 40) : [];
    const lockets = Array.isArray(body.lockets) ? body.lockets.slice(0, 25) : [];
    const sosAlerts = Array.isArray(body.sosAlerts) ? body.sosAlerts.slice(0, 30) : [];
    const campaigns = Array.isArray(body.campaigns) ? body.campaigns.slice(0, 20) : [];

    const payload = {
      carpools,
      lockets,
      sosAlerts,
      campaigns,
      moderationConfig: body.moderationConfig || null,
      updatedAt: new Date().toISOString(),
    };

    const serialized = JSON.stringify(payload);
    if (serialized.length > 2_000_000) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Dữ liệu đồng bộ vượt quá giới hạn 2MB mỗi lần ghi.',
        }),
        {
          status: 413,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }

    await kvSet(creds, KV_STATE_KEY, serialized);

    return new Response(
      JSON.stringify({
        ok: true,
        cloudSyncEnabled: true,
        saved: true,
        updatedAt: payload.updatedAt,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Lỗi đồng bộ Vercel KV',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}
