import { CarpoolPost, LocketMoment, SosAlert } from '../types';
import { STORAGE_KEYS } from './ctuHelpers';

export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // ~5MB typical browser localStorage budget
export const MAX_CARPOOL_RECORDS = 40;
export const MAX_LOCKET_RECORDS = 25;
export const MAX_SOS_HISTORY_DAYS = 7;

export interface StorageBreakdownItem {
  key: string;
  label: string;
  bytes: number;
  count: number;
}

export interface StorageStats {
  totalBytes: number;
  quotaBytes: number;
  usagePercent: number;
  breakdown: StorageBreakdownItem[];
}

export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savedPercent: number;
}

/**
 * Compresses user-uploaded image files via offscreen Canvas before storing in localStorage
 * so student phone photos (3-5MB) shrink to ~80-150KB cleanly.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 960,
  quality = 0.78
): Promise<CompressedImageResult> {
  const originalBytes = file.size;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: String(reader.result || ''),
            originalBytes,
            compressedBytes: originalBytes,
            savedPercent: 0,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        const compressedBytes = Math.round((compressedDataUrl.length * 3) / 4);
        const savedPercent =
          originalBytes > 0
            ? Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100))
            : 0;

        resolve({
          dataUrl: compressedDataUrl,
          originalBytes,
          compressedBytes,
          savedPercent,
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function formatBytesVi(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getStorageStats(): StorageStats {
  const items: Array<{ key: string; label: string }> = [
    { key: STORAGE_KEYS.CARPOOLS, label: 'Bảng tin Ghép xe 40km' },
    { key: STORAGE_KEYS.LOCKETS, label: 'Khoảnh khắc Locket CSHG' },
    { key: STORAGE_KEYS.SOS_ALERTS, label: 'Tín hiệu SOS & Cứu hộ' },
    { key: STORAGE_KEYS.CAMPAIGNS, label: 'Chiến dịch Đoàn - Hội' },
    { key: STORAGE_KEYS.USERS_DB, label: 'Hồ sơ & Tài khoản CTU' },
    { key: STORAGE_KEYS.CURRENT_USER, label: 'Phiên đăng nhập hiện tại' },
  ];

  const breakdown: StorageBreakdownItem[] = items.map(({ key, label }) => {
    try {
      const raw = localStorage.getItem(key) || '';
      const bytes = new Blob([raw]).size;
      let count = 0;
      if (raw) {
        const parsed = JSON.parse(raw);
        count = Array.isArray(parsed) ? parsed.length : 1;
      }
      return { key, label, bytes, count };
    } catch {
      return { key, label, bytes: 0, count: 0 };
    }
  });

  const totalBytes = breakdown.reduce((acc, item) => acc + item.bytes, 0);
  const usagePercent = Math.min(100, Math.round((totalBytes / STORAGE_QUOTA_BYTES) * 100));

  return {
    totalBytes,
    quotaBytes: STORAGE_QUOTA_BYTES,
    usagePercent,
    breakdown,
  };
}

/**
 * Prunes expired resolved SOS records (>7 days), old past carpools (>3 days past departure),
 * and caps feed history to maintain fast localStorage performance.
 */
export function pruneAppData(data: {
  carpools: CarpoolPost[];
  lockets: LocketMoment[];
  sosAlerts: SosAlert[];
}): {
  carpools: CarpoolPost[];
  lockets: LocketMoment[];
  sosAlerts: SosAlert[];
  removedCount: number;
} {
  const now = Date.now();
  const threeDaysAgoStr = new Date(now - 3 * 86400000).toISOString().split('T')[0];
  const sevenDaysMs = MAX_SOS_HISTORY_DAYS * 86400000;

  const keptCarpools = data.carpools
    .filter((ride) => ride.departureDate >= threeDaysAgoStr)
    .slice(0, MAX_CARPOOL_RECORDS);

  const keptLockets = data.lockets.slice(0, MAX_LOCKET_RECORDS);

  const keptSos = data.sosAlerts.filter((sos) => {
    if (sos.status !== 'resolved') return true;
    const refTime = new Date(sos.resolvedAt || sos.createdAt).getTime();
    return now - refTime <= sevenDaysMs;
  });

  const removedCount =
    data.carpools.length -
    keptCarpools.length +
    (data.lockets.length - keptLockets.length) +
    (data.sosAlerts.length - keptSos.length);

  return {
    carpools: keptCarpools,
    lockets: keptLockets,
    sosAlerts: keptSos,
    removedCount,
  };
}

export function safeSaveWithQuotaRecovery<T>(
  key: string,
  value: T,
  onQuotaCleanup?: () => void
): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    if (onQuotaCleanup) {
      onQuotaCleanup();
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function exportAllDataJson(): string {
  const snapshot: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    app: 'CTU-HG Connect — Hòa An Hub',
    version: 1,
    data: {},
  };

  const dataObj: Record<string, unknown> = {};
  Object.entries(STORAGE_KEYS).forEach(([k, storageKey]) => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) dataObj[k] = JSON.parse(raw);
    } catch {
      // skip invalid entry
    }
  });
  snapshot.data = dataObj;

  return JSON.stringify(snapshot, null, 2);
}
