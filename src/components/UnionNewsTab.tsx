import React, { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Megaphone,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CampusNews,
  CarpoolPost,
  LocketMoment,
  ModerationConfig,
  ModerationStatus,
  NewsCategory,
  SosAlert,
  StudentUser,
  VolunteerCampaign,
} from '../types';
import { formatPhoneNumber } from '../utils/ctuHelpers';
import { ModerationConsole } from './ModerationConsole';

interface UnionNewsTabProps {
  currentUser: StudentUser;
  newsList: CampusNews[];
  campaigns: VolunteerCampaign[];
  carpools: CarpoolPost[];
  lockets: LocketMoment[];
  sosAlerts: SosAlert[];
  moderationConfig: ModerationConfig;
  onToggleRegisterCampaign: (campaignId: string) => void;
  onUpdateModerationConfig: (next: ModerationConfig) => void;
  onModerateItem: (
    kind: 'carpool' | 'locket' | 'sos',
    id: string,
    nextStatus: ModerationStatus,
    note?: string
  ) => void;
}

const NEWS_CATEGORIES: Array<'Tất cả' | NewsCategory> = [
  'Tất cả',
  'Tin Cơ Sở',
  'Đoàn Thanh Niên',
  'Hội Sinh Viên',
  'Học Vụ - Xe Buýt',
];

export const UnionNewsTab: React.FC<UnionNewsTabProps> = ({
  currentUser,
  newsList,
  campaigns,
  carpools,
  lockets,
  sosAlerts,
  moderationConfig,
  onToggleRegisterCampaign,
  onUpdateModerationConfig,
  onModerateItem,
}) => {
  const [subView, setSubView] = useState<'feed' | 'moderation'>('feed');
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | NewsCategory>('Tất cả');
  const [activeArticle, setActiveArticle] = useState<CampusNews | null>(null);
  const [confirmCampaign, setConfirmCampaign] = useState<VolunteerCampaign | null>(null);

  const flaggedCount = useMemo(() => {
    const all = [...carpools, ...lockets, ...sosAlerts];
    return all.filter((i) => i.moderation?.status === 'flagged').length;
  }, [carpools, lockets, sosAlerts]);

  const filteredNews = useMemo(() => {
    if (selectedCategory === 'Tất cả') return newsList;
    return newsList.filter((item) => item.category === selectedCategory);
  }, [newsList, selectedCategory]);

  const handleConfirmRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmCampaign) return;
    onToggleRegisterCampaign(confirmCampaign.id);
    setConfirmCampaign(null);
  };

  return (
    <div className="space-y-6">
      {/* Sub-view Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSubView('feed')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'feed'
                ? 'bg-white text-[#0054A6] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tin Cơ Sở & Tuyển TNV
          </button>
          <button
            type="button"
            onClick={() => setSubView('moderation')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'moderation'
                ? 'bg-white text-[#0054A6] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#00A859]" />
            <span>Hậu kiểm & Duyệt tự động</span>
            {flaggedCount > 0 && (
              <span className="font-mono-tabular text-[11px] font-bold text-amber-700">
                ({flaggedCount})
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2">
          Vai trò hiện tại:{' '}
          <strong className="text-slate-800">
            {currentUser.role === 'officer' ? 'Cán bộ Đoàn - Hội (Kiểm duyệt)' : 'Sinh viên CTU'}
          </strong>
        </p>
      </div>

      {subView === 'moderation' ? (
        <ModerationConsole
          currentUser={currentUser}
          config={moderationConfig}
          carpools={carpools}
          lockets={lockets}
          sosAlerts={sosAlerts}
          onUpdateConfig={onUpdateModerationConfig}
          onModerateItem={onModerateItem}
        />
      ) : (
        <div className="space-y-8">
      {/* SECTION 1: OFFICIAL CAMPUS & UNION NEWS */}
      <section aria-label="Bảng tin chính thống Cơ sở Hậu Giang" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#0054A6]" />
              Bảng tin chính thống Cơ sở Hậu Giang
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Cập nhật lịch xe buýt đưa đón, thông báo học vụ và tin tức từ Đoàn Thanh niên – Hội Sinh viên.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {NEWS_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-[#0054A6] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNews.map((item) => (
            <article
              key={item.id}
              onClick={() => setActiveArticle(item)}
              className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-[#0054A6]/40 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs text-slate-500">
                  <span className="font-bold text-[#0054A6]">[{item.category}]</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.authorOrg}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.publishedAt}</span>
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-2 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.summary}</p>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs font-semibold text-[#0054A6]">
                <span>{item.isPinned ? 'Thông báo quan trọng' : 'Xem chi tiết thông báo'}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 2: VOLUNTEER & CAMPAIGN RECRUITMENT PORTAL */}
      <section aria-label="Cổng tuyển tình nguyện viên Đoàn Hội" className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#00A859]" />
            Cổng Tuyển Lực Lượng & Hoạt Động Tình Nguyện
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Đăng ký nhanh bằng hồ sơ CTU đã xác thực để nhận điểm rèn luyện và giấy chứng nhận hoạt động.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {campaigns.map((camp) => {
            const isRegistered = camp.registeredUserIds.includes(currentUser.id);
            const progressPct = Math.min(
              100,
              Math.round((camp.registeredCount / camp.targetCount) * 100)
            );
            const isFull = camp.registeredCount >= camp.targetCount && !isRegistered;

            return (
              <article
                key={camp.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#00A859]">
                        {camp.category} · {camp.organizer}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{camp.title}</h3>
                    </div>
                    {isRegistered && (
                      <span className="text-xs font-bold text-[#00A859] flex items-center gap-1 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Đã đăng ký
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{camp.description}</p>

                  <div className="space-y-1.5 text-xs text-slate-700">
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{camp.timeRange}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{camp.location}</span>
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Chỉ tiêu lực lượng
                      </span>
                      <span className="font-mono-tabular font-bold text-slate-900">
                        {camp.registeredCount}/{camp.targetCount} SV ({progressPct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isRegistered ? 'bg-[#00A859]' : 'bg-[#0054A6]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-700">{camp.benefits}</p>

                  {isRegistered ? (
                    <button
                      type="button"
                      onClick={() => onToggleRegisterCampaign(camp.id)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-50 border border-[#00A859]/30 text-[#00A859] hover:bg-emerald-100 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Đã đăng ký (Hủy)
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => setConfirmCampaign(camp)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isFull
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-[#0054A6] hover:bg-[#004488] text-white'
                      }`}
                    >
                      {isFull ? 'Đã đủ chỉ tiêu' : 'Đăng ký tham gia'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
        </div>
      )}

      {/* ARTICLE READER MODAL */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[88vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-[#0054A6]">
                [{activeArticle.category}] · {activeArticle.publishedAt}
              </span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-900 leading-snug">
                {activeArticle.title}
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                Đơn vị ban hành: {activeArticle.authorOrg}
              </p>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-4">
                {activeArticle.content}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Đóng thông báo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VOLUNTEER AUTO-FILL CONFIRMATION MODAL */}
      {confirmCampaign && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Xác nhận đăng ký tình nguyện viên
              </h3>
              <button
                type="button"
                onClick={() => setConfirmCampaign(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRegistration} className="p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#00A859]">{confirmCampaign.organizer}</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {confirmCampaign.title}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                <p className="font-bold text-slate-700 flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-[#0054A6]" />
                  Thông tin tự động lấy từ hồ sơ CTU đã xác thực
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-slate-700">
                  <div>
                    <span className="text-slate-500 block">Họ tên</span>
                    <span className="font-semibold text-slate-900">{currentUser.fullName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">MSSV</span>
                    <span className="font-mono-tabular font-bold text-[#0054A6]">
                      {currentUser.mssv}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Ngành / Khóa</span>
                    <span className="font-semibold text-slate-900">{currentUser.majorCohort}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">SĐT / Zalo</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {formatPhoneNumber(currentUser.phone)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmCampaign(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-xs font-bold cursor-pointer"
                >
                  Xác nhận đăng ký tham gia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
