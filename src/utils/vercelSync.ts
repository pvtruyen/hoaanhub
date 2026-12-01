import {
  CarpoolPost,
  LocketMoment,
  ModerationConfig,
  SosAlert,
  VolunteerCampaign,
} from '../types';

export interface VercelHealthStatus {
  reachable: boolean;
  runtime: 'vercel-serverless' | 'local-static';
  environment: string;
  region: string;
  cloudSyncEnabled: boolean;
  storageProvider: string;
  checkedAt: string;
}

export interface SharedCloudState {
  carpools?: CarpoolPost[];
  lockets?: LocketMoment[];
  sosAlerts?: SosAlert[];
  campaigns?: VolunteerCampaign[];
  moderationConfig?: ModerationConfig;
  updatedAt?: string;
}

export async function checkVercelHealth(): Promise<VercelHealthStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error('Health endpoint unavailable');
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Non-JSON response');
    }
    const data = (await res.json()) as {
      ok?: boolean;
      environment?: string;
      region?: string;
      cloudSyncEnabled?: boolean;
      storageProvider?: string;
    };
    return {
      reachable: Boolean(data.ok),
      runtime: 'vercel-serverless',
      environment: data.environment || 'production',
      region: data.region || 'sin1',
      cloudSyncEnabled: Boolean(data.cloudSyncEnabled),
      storageProvider: data.storageProvider || 'browser-local-only',
      checkedAt: new Date().toISOString(),
    };
  } catch {
    clearTimeout(timer);
    return {
      reachable: false,
      runtime: 'local-static',
      environment: 'browser',
      region: 'local',
      cloudSyncEnabled: false,
      storageProvider: 'browser-local-only',
      checkedAt: new Date().toISOString(),
    };
  }
}

export async function pullVercelCloudState(): Promise<{
  cloudSyncEnabled: boolean;
  state: SharedCloudState | null;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/sync', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { cloudSyncEnabled: false, state: null };
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { cloudSyncEnabled: false, state: null };
    }
    const data = (await res.json()) as {
      cloudSyncEnabled?: boolean;
      state?: SharedCloudState | null;
    };
    return {
      cloudSyncEnabled: Boolean(data.cloudSyncEnabled),
      state: data.state || null,
    };
  } catch {
    clearTimeout(timer);
    return { cloudSyncEnabled: false, state: null };
  }
}

export async function pushVercelCloudState(
  state: SharedCloudState
): Promise<{ saved: boolean; cloudSyncEnabled: boolean }> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (!res.ok) return { saved: false, cloudSyncEnabled: false };
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { saved: false, cloudSyncEnabled: false };
    }
    const data = (await res.json()) as {
      saved?: boolean;
      cloudSyncEnabled?: boolean;
    };
    return {
      saved: Boolean(data.saved),
      cloudSyncEnabled: Boolean(data.cloudSyncEnabled),
    };
  } catch {
    return { saved: false, cloudSyncEnabled: false };
  }
}
