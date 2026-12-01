function getKvCredentials() {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return {
    configured: Boolean(url && token),
  };
}

export async function GET(): Promise<Response> {
  const kv = getKvCredentials();

  return new Response(
    JSON.stringify({
      ok: true,
      service: 'CTU-HG Connect Vercel API',
      runtime: 'vercel-serverless',
      environment: process.env.VERCEL_ENV || 'development',
      region: process.env.VERCEL_REGION || 'local',
      cloudSyncEnabled: kv.configured,
      storageProvider: kv.configured ? 'vercel-kv-rest' : 'browser-local-only',
      timestamp: new Date().toISOString(),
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
