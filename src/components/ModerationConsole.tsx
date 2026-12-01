import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CarpoolPost,
  LocketMoment,
  ModerationConfig,
  ModerationRecord,
  ModerationStatus,
  SosAlert,
  StudentUser,
} from '../types';
import { formatRelativeVi } from '../utils/ctuHelpers';

interface ModerationConsoleProps {
  currentUser: StudentUser;
  config: ModerationConfig;
  carpools: CarpoolPost[];
  lockets: LocketMoment[];
  sosAlerts: SosAlert[];
  onUpdateConfig: (next: ModerationConfig) => void;
  onModerateItem: (
    kind: 'carpool' | 'locket' | 'sos',
    id: string,
    nextStatus: ModerationStatus,
    note?: string
  ) => void;
}

interface UnifiedModerationItem {
  kind: 'carpool' | 'locket' | 'sos';
  id: string;
  title: string;
  subtitle: string;
  authorName: string;
  authorMssv: string;
  createdAt: string;
  moderation: ModerationRecord;
}

export const ModerationConsole: React.FC<ModerationConsoleProps> = ({
  config,
  carpools,
  lockets,
  sosAlerts,
  onUpdateConfig,
  onModerateItem,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_review' | 'auto_approved' | 'hidden'>('needs_review');

  const unifiedItems = useMemo<UnifiedModerationItem[]>(() => {
    const defaultRecord = (createdAt: string): ModerationRecord => ({
      status: 'auto_approved',
      reason: 'Phê duyệt tự động: Tài khoản CTU đã xác thực.',
      checkedAt: createdAt,
      reports: [],
    });

    const rideItems: UnifiedModerationItem[] = carpools.map((r) => ({
      kind: 'carpool',
      id: r.id,
      title: `Ghép xe: ${r.pickupPoint} → ${r.dropoffPoint}`,
      subtitle: `${r.departureTime} · ${r.fuelShare} · ${r.vehicleType}`,
      authorName: r.authorName,
      authorMssv: r.authorMssv,
      createdAt: r.createdAt,
      moderation: r.moderation || defaultRecord(r.createdAt),
    }));

    const locketItems: UnifiedModerationItem[] = lockets.map((l) => ({
      kind: 'locket',
      id: l.id,
      title: `Locket: ${l.caption}`,
      subtitle: `${l.locationTag} · ${l.moodLabel}`,
      authorName: l.authorName,
      authorMssv: l.authorMssv,
      createdAt: l.createdAt,
      moderation: l.moderation || defaultRecord(l.createdAt),
    }));

    const sosItems: UnifiedModerationItem[] = sosAlerts.map((s) => ({
      kind: 'sos',
      id: s.id,
      title: `SOS: ${s.issueType}`,
      subtitle: s.locationText,
      authorName: s.requesterName,
      authorMssv: s.requesterMssv,
      createdAt: s.createdAt,
      moderation: s.moderation || defaultRecord(s.createdAt),
    }));

    return [...rideItems, ...locketItems, ...sosItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [carpools, lockets, sosAlerts]);

  const counts = useMemo(() => {
    let flagged = 0;
    let autoApproved = 0;
    let manualApproved = 0;
    let hidden = 0;
    unifiedItems.forEach((item) => {
      if (item.moderation.status === 'flagged') flagged += 1;
      else if (item.moderation.status === 'auto_approved') autoApproved += 1;
      else if (item.moderation.status === 'approved') manualApproved += 1;
      else if (item.moderation.status === 'hidden') hidden += 1;
    });
    return { flagged, autoApproved, manualApproved, hidden, total: unifiedItems.length };
  }, [unifiedItems]);

  const filteredItems = useMemo(() => {
    return unifiedItems.filter((item) => {
      if (statusFilter === 'needs_review') {
        return item.moderation.status === 'flagged' || item.moderation.reports.length > 0;
      }
      if (statusFilter === 'auto_approved') {
        return item.moderation.status === 'auto_approved' || item.moderation.status === 'approved';
      }
      if (statusFilter === 'hidden') {
        return item.moderation.status === 'hidden';
      }
      return true;
    });
  }, [unifiedItems, statusFilter]);

  const statusLabel = (status: ModerationStatus) => {
    switch (status) {
      case 'auto_approved':
        return { text: 'Phê duyệt tự động', color: 'text-[#00A859]' };
      case 'approved':
        return { text: 'Đã hậu kiểm · Hợp lệ', color: 'text-[#0054A6]' };
      case 'flagged':
        return { text: 'Cần hậu kiểm duyệt', color: 'text-amber-700' };
      case 'hidden':
        return { text: 'Đã tạm ẩn / Vi phạm', color: 'text-red-700' };
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Phê duyệt tự động</p>
          <p className="text-2xl font-extrabold text-[#00A859] font-mono-tabular mt-1">
            {counts.autoApproved}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Cần hậu kiểm</p>
          <p className="text-2xl font-extrabold text-amber-600 font-mono-tabular mt-1">
            {counts.flagged}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Đã duyệt thủ công</p>
          <p className="text-2xl font-extrabold text-[#0054A6] font-mono-tabular mt-1">
            {counts.manualApproved}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Đã tạm ẩn</p>
          <p className="text-2xl font-extrabold text-red-600 font-mono-tabular mt-1">
            {counts.hidden}
          </p>
        </div>
      </div>

      {/* Auto-Approval Policy Configuration */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0054A6]" />
              Quy tắc Phê duyệt tự động & Hậu kiểm
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sinh viên có Tích xanh CTU được đăng bài tức thì nếu đạt chuẩn an toàn; bài có dấu hiệu bất thường sẽ tự động gắn cờ hậu kiểm.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Tự động duyệt bài từ sinh viên đã xác thực CTU
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Hiển thị ngay tin ghép xe, Locket và SOS hợp lệ không cần chờ duyệt tay
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.autoApproveVerifiedUsers}
              onChange={(e) =>
                onUpdateConfig({ ...config, autoApproveVerifiedUsers: e.target.checked })
              }
              className="w-4 h-4 accent-[#0054A6] mt-0.5 shrink-0"
            />
          </label>

          <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Gắn cờ hậu kiểm nếu chứa liên kết ngoài
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Ngăn chặn link rút gọn lừa đảo hoặc quảng cáo thương mại trái phép
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.blockExternalLinks}
              onChange={(e) =>
                onUpdateConfig({ ...config, blockExternalLinks: e.target.checked })
              }
              className="w-4 h-4 accent-[#0054A6] mt-0.5 shrink-0"
            />
          </label>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Ngưỡng chia xăng tối đa để tự duyệt (40km)
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Vượt ngưỡng này bài vẫn đăng nhưng chuyển vào hàng đợi hậu kiểm
              </span>
            </div>
            <select
              value={config.maxFuelShareVnd}
              onChange={(e) =>
                onUpdateConfig({ ...config, maxFuelShareVnd: Number(e.target.value) })
              }
              className="min-h-[38px] px-2.5 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg border border-slate-200 bg-white"
            >
              <option value={30000}>30.000đ</option>
              <option value={50000}>50.000đ</option>
              <option value={80000}>80.000đ</option>
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Tự động tạm ẩn khi đủ số báo cáo cộng đồng
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Ẩn tạm thời khỏi bảng tin cho đến khi cán bộ Đoàn - Hội hậu kiểm
              </span>
            </div>
            <select
              value={config.autoHideReportThreshold}
              onChange={(e) =>
                onUpdateConfig({ ...config, autoHideReportThreshold: Number(e.target.value) })
              }
              className="min-h-[38px] px-2.5 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg border border-slate-200 bg-white"
            >
              <option value={1}>1 báo cáo</option>
              <option value={2}>2 báo cáo</option>
              <option value={3}>3 báo cáo</option>
            </select>
          </div>
        </div>
      </section>

      {/* Post-Moderation Queue */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0054A6]" />
            Hàng đợi Hậu kiểm duyệt & Nhật ký tự động
          </h3>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('needs_review')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === 'needs_review'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Cần hậu kiểm ({counts.flagged})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('auto_approved')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === 'auto_approved'
                  ? 'bg-white text-[#00A859] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Đã duyệt ({counts.autoApproved + counts.manualApproved})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('hidden')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === 'hidden' ? 'bg-white text-red-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Đã ẩn ({counts.hidden})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Tất cả ({counts.total})
            </button>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#00A859] mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-900">
              Không có nội dung nào trong mục này
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Mọi bài đăng đạt tiêu chuẩn an toàn đều đã được hệ thống phê duyệt tự động.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const label = statusLabel(item.moderation.status);
              return (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-bold text-slate-800">{item.authorName}</span>
                        <span className="font-mono-tabular">{item.authorMssv}</span>
                        <BadgeCheck className="w-3.5 h-3.5 text-[#0054A6]" />
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeVi(item.createdAt)}</span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">{item.title}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">{item.subtitle}</p>
                    </div>

                    <span className={`text-xs font-bold whitespace-nowrap ${label.color}`}>
                      {label.text}
                    </span>
                  </div>

                  {/* Automated Decision Reason & Community Reports */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 space-y-2 text-xs">
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Kết quả bộ lọc:</strong>{' '}
                      {item.moderation.reason}
                    </p>
                    {item.moderation.reviewedBy && (
                      <p className="text-[#0054A6] font-medium">
                        Cán bộ hậu kiểm: {item.moderation.reviewedBy}
                      </p>
                    )}
                    {item.moderation.reports.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-200/80 space-y-1">
                        <p className="font-bold text-amber-800 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Báo cáo từ sinh viên ({item.moderation.reports.length}):
                        </p>
                        {item.moderation.reports.map((rep) => (
                          <p key={rep.id} className="text-slate-600 pl-5">
                            • {rep.reporterName} ({rep.reporterMssv}): {rep.reason}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Officer Post-Moderation Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {item.moderation.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          onModerateItem(
                            item.kind,
                            item.id,
                            'approved',
                            'Cán bộ Đoàn - Hội đã hậu kiểm và xác nhận hợp lệ.'
                          )
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Duyệt giữ lại
                      </button>
                    )}

                    {item.moderation.status !== 'hidden' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onModerateItem(
                            item.kind,
                            item.id,
                            'hidden',
                            'Đã ẩn sau hậu kiểm duyệt do chưa phù hợp quy định CSHG.'
                          )
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        Ẩn bài viết
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onModerateItem(
                            item.kind,
                            item.id,
                            'approved',
                            'Đã khôi phục hiển thị sau hậu kiểm duyệt.'
                          )
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Khôi phục bài
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
