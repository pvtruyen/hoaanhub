import React, { useRef } from 'react';
import {
  Cloud,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  exportAllDataJson,
  formatBytesVi,
  getStorageStats,
  MAX_CARPOOL_RECORDS,
  MAX_LOCKET_RECORDS,
  MAX_SOS_HISTORY_DAYS,
} from '../utils/storageManager';
import { VercelHealthStatus } from '../utils/vercelSync';

interface StoragePanelProps {
  onCleanupOldData: () => void;
  onImportBackupJson: (rawJson: string) => void;
  onSyncWithVercel: () => void;
  vercelStatus: VercelHealthStatus | null;
  isSyncingVercel: boolean;
  refreshTick: number;
}

export const StoragePanel: React.FC<StoragePanelProps> = ({
  onCleanupOldData,
  onImportBackupJson,
  onSyncWithVercel,
  vercelStatus,
  isSyncingVercel,
  refreshTick,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Recompute real localStorage byte breakdown whenever refreshTick changes
  const stats = React.useMemo(() => getStorageStats(), [refreshTick]);

  const handleDownloadBackup = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ctu-hg-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackupJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0054A6]" />
            Quản lý lưu trữ & Tối ưu bộ nhớ
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tự động nén ảnh Locket trước khi lưu, giới hạn {MAX_CARPOOL_RECORDS} tin ghép xe /{' '}
            {MAX_LOCKET_RECORDS} thẻ Locket và tự dọn SOS đã xử lý quá {MAX_SOS_HISTORY_DAYS} ngày.
          </p>
        </div>

        <span className="font-mono-tabular text-xs font-bold text-[#0054A6] whitespace-nowrap">
          {formatBytesVi(stats.totalBytes)} / {formatBytesVi(stats.quotaBytes)} ({stats.usagePercent}%)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            stats.usagePercent > 75
              ? 'bg-red-600'
              : stats.usagePercent > 45
              ? 'bg-amber-500'
              : 'bg-[#00A859]'
          }`}
          style={{ width: `${Math.max(2, stats.usagePercent)}%` }}
        />
      </div>

      {/* Breakdown Table */}
      <div className="divide-y divide-slate-100 text-xs">
        {stats.breakdown.map((item) => (
          <div key={item.key} className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-slate-700 font-medium flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{item.label}</span>
            </span>
            <span className="font-mono-tabular text-slate-900 font-semibold">
              {item.count} mục · {formatBytesVi(item.bytes)}
            </span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="pt-2 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onCleanupOldData}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Dọn dẹp dữ liệu cũ
        </button>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#00A859]" />
          Xuất sao lưu JSON
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleUploadBackup}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-[#0054A6]" />
          Khôi phục từ JSON
        </button>
      </div>

      {/* Vercel Serverless & KV Cloud Sync Status */}
      <div className="pt-4 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Cloud className="w-4 h-4 text-[#0054A6]" />
              Kết nối Vercel Serverless & Cloud Sync
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {vercelStatus?.cloudSyncEnabled
                ? `Đã kết nối Vercel KV (${vercelStatus.region}) · Đồng bộ đa thiết bị đang bật.`
                : vercelStatus?.reachable
                ? `Đã kết nối Vercel API (${vercelStatus.region}) · Chưa gắn Vercel KV, đang lưu trên trình duyệt.`
                : 'Đang chạy cục bộ (localStorage) · Sẵn sàng triển khai lên Vercel với /api/health, /api/sync và /api/moderate.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isSyncingVercel}
            onClick={onSyncWithVercel}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#0054A6]/30 text-[#0054A6] hover:bg-[#0054A6]/5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingVercel ? 'animate-spin' : ''}`} />
            {isSyncingVercel ? 'Đang kiểm tra...' : 'Kiểm tra & Đồng bộ Vercel'}
          </button>
        </div>
      </div>
    </section>
  );
};
