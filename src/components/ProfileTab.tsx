import React, { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Car,
  Check,
  LogOut,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  CarpoolPost,
  SosAlert,
  StudentUser,
  StudySchedule,
  VolunteerCampaign,
} from '../types';
import { formatPhoneNumber } from '../utils/ctuHelpers';
import { VercelHealthStatus } from '../utils/vercelSync';
import { StoragePanel } from './StoragePanel';

interface ProfileTabProps {
  currentUser: StudentUser;
  carpools: CarpoolPost[];
  sosAlerts: SosAlert[];
  campaigns: VolunteerCampaign[];
  storageRefreshTick: number;
  vercelStatus: VercelHealthStatus | null;
  isSyncingVercel: boolean;
  onUpdateSchedule: (schedule: StudySchedule) => void;
  onToggleRole: () => void;
  onCleanupOldData: () => void;
  onImportBackupJson: (rawJson: string) => void;
  onSyncWithVercel: () => void;
  onLogout: () => void;
  onResetDemoData: () => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const ProfileTab: React.FC<ProfileTabProps> = ({
  currentUser,
  carpools,
  sosAlerts,
  campaigns,
  storageRefreshTick,
  vercelStatus,
  isSyncingVercel,
  onUpdateSchedule,
  onToggleRole,
  onCleanupOldData,
  onImportBackupJson,
  onSyncWithVercel,
  onLogout,
  onResetDemoData,
}) => {
  const [daysAtCshg, setDaysAtCshg] = useState<string[]>(currentUser.schedule.daysAtCshg);
  const [preferredDirection, setPreferredDirection] = useState<
    StudySchedule['preferredDirection']
  >(currentUser.schedule.preferredDirection);
  const [scheduleNote, setScheduleNote] = useState(currentUser.schedule.note);
  const [savedNotice, setSavedNotice] = useState(false);

  const myCreatedRides = useMemo(
    () => carpools.filter((r) => r.authorId === currentUser.id),
    [carpools, currentUser.id]
  );

  const myMatchedRides = useMemo(
    () => carpools.filter((r) => r.matchedUserIds.includes(currentUser.id)),
    [carpools, currentUser.id]
  );

  const myRegisteredCampaigns = useMemo(
    () => campaigns.filter((c) => c.registeredUserIds.includes(currentUser.id)),
    [campaigns, currentUser.id]
  );

  const myHelpedSosCount = useMemo(
    () => sosAlerts.filter((s) => s.helperId === currentUser.id).length,
    [sosAlerts, currentUser.id]
  );

  const trustBadges = useMemo(() => {
    const badges: string[] = ['Đã xác thực CTU'];
    if (myCreatedRides.length > 0 || myMatchedRides.length > 0) {
      badges.push('Tài xế / Bạn đồng hành thân thiện');
    }
    if (myRegisteredCampaigns.length > 0) {
      badges.push('Chiến sĩ tình nguyện tích cực');
    }
    if (myHelpedSosCount > 0) {
      badges.push('Hiệp sĩ cứu hộ tuyến 40km');
    }
    return badges;
  }, [myCreatedRides.length, myMatchedRides.length, myRegisteredCampaigns.length, myHelpedSosCount]);

  const toggleDay = (day: string) => {
    setDaysAtCshg((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSchedule({
      daysAtCshg,
      preferredDirection,
      note: scheduleNote.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: DIGITAL STUDENT ID CARD */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#0054A6] via-[#00468B] to-[#007D5C] text-white p-6 shadow-md relative overflow-hidden">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-blue-100/90">
                  Trường Đại học Cần Thơ · Cơ sở Hậu Giang
                </p>
                <h2 className="text-lg font-extrabold tracking-tight mt-0.5">
                  Thẻ Sinh Viên Điện Tử
                </h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center font-extrabold text-sm">
                CTU
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xl font-bold">{currentUser.fullName}</p>
                  {currentUser.isVerified && (
                    <BadgeCheck className="w-5 h-5 text-[#34D399]" aria-label="Đã xác thực CTU" />
                  )}
                </div>
                <p className="text-xs text-blue-100 mt-0.5">{currentUser.majorCohort}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15 text-xs">
                <div>
                  <span className="text-blue-100/80 block">Mã số sinh viên</span>
                  <span className="font-mono-tabular text-sm font-bold tracking-wide mt-0.5 block">
                    {currentUser.mssv}
                  </span>
                </div>
                <div>
                  <span className="text-blue-100/80 block">Trạng thái xác thực</span>
                  <span className="font-semibold text-[#34D399] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Đã xác thực CTU
                  </span>
                </div>
              </div>

              <div className="pt-2 space-y-1.5 text-xs text-blue-50">
                <p className="flex items-center gap-2 truncate">
                  <Mail className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                  <span className="truncate">{currentUser.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                  <span className="font-mono-tabular">{formatPhoneNumber(currentUser.phone)}</span>
                </p>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="mt-5 pt-4 border-t border-white/15">
              <p className="text-[11px] text-blue-100/80 mb-1.5">Huy hiệu uy tín cộng đồng</p>
              <p className="text-xs font-semibold text-white leading-relaxed">
                {trustBadges.join(' · ')}
              </p>
            </div>
          </div>

          {/* Role Switcher & Storage Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900">Chế độ tài khoản</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {currentUser.role === 'officer'
                  ? 'Đang bật quyền Cán bộ Đoàn - Hội (Hậu kiểm duyệt)'
                  : 'Đang dùng quyền Sinh viên CTU tiêu chuẩn'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleRole}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0054A6] whitespace-nowrap cursor-pointer"
            >
              {currentUser.role === 'officer' ? 'Về Sinh viên' : 'Bật Cán bộ duyệt'}
            </button>
          </div>

          <StoragePanel
            refreshTick={storageRefreshTick}
            vercelStatus={vercelStatus}
            isSyncingVercel={isSyncingVercel}
            onCleanupOldData={onCleanupOldData}
            onImportBackupJson={onImportBackupJson}
            onSyncWithVercel={onSyncWithVercel}
          />

          {/* Account Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất tài khoản
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Khôi phục dữ liệu mẫu
            </button>
          </div>
        </div>

        {/* RIGHT: SCHEDULE PLANNER + PERSONAL HISTORIES */}
        <div className="lg:col-span-7 space-y-6">
          {/* Study Schedule at CSHG */}
          <form
            onSubmit={handleSaveSchedule}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0054A6]" />
                  Lịch học tại Cơ sở Hậu Giang
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lưu lịch học để hệ thống tự động gợi ý các chuyến ghép xe phù hợp ở Tab Ghép xe.
                </p>
              </div>
              {savedNotice && (
                <span className="text-xs font-bold text-[#00A859] flex items-center gap-1 whitespace-nowrap">
                  <Check className="w-4 h-4" />
                  Đã lưu
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Các ngày học tại CSHG Hòa An trong tuần
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((day) => {
                  const active = daysAtCshg.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`min-h-[40px] min-w-[44px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0054A6] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tuyến ưu tiên gợi ý
                </label>
                <select
                  value={preferredDirection}
                  onChange={(e) =>
                    setPreferredDirection(e.target.value as StudySchedule['preferredDirection'])
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="both">Cả 2 chiều (Khu II ↔ Hòa An)</option>
                  <option value="to_hg">Khu II Cần Thơ → CSHG Hòa An</option>
                  <option value="to_ct">CSHG Hòa An → Khu II Cần Thơ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú lịch trình
                </label>
                <input
                  type="text"
                  value={scheduleNote}
                  onChange={(e) => setScheduleNote(e.target.value)}
                  placeholder="VD: Thứ 2-4 học Hòa An, Thứ 5 về Cần Thơ"
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Lưu lịch học cá nhân
              </button>
            </div>
          </form>

          {/* Ride History */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Car className="w-4 h-4 text-[#0054A6]" />
              Lịch sử chuyến đi đã tạo & đã ghép (
              <span className="tabular-nums">
                {myCreatedRides.length + myMatchedRides.length}
              </span>
              )
            </h3>

            {myCreatedRides.length + myMatchedRides.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Bạn chưa đăng hoặc ghép chuyến đi nào. Hãy sang tab Ghép xe & SOS để tìm bạn đồng hành nhé!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myCreatedRides.map((ride) => (
                  <div key={ride.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#0054A6]">Tin bạn đã đăng</p>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">
                        {ride.pickupPoint} → {ride.dropoffPoint}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                        {ride.departureTime} · {ride.departureDate} · {ride.matchedUserIds.length} người đã ghép
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {ride.fuelShare}
                    </span>
                  </div>
                ))}
                {myMatchedRides.map((ride) => (
                  <div key={ride.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#00A859]">Đã ghép chuyến cùng {ride.authorName}</p>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">
                        {ride.pickupPoint} → {ride.dropoffPoint}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                        {ride.departureTime} · Zalo/SĐT: {formatPhoneNumber(ride.authorPhone)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#00A859] whitespace-nowrap">
                      Đã mở khóa SĐT
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Registered Union Campaigns */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#00A859]" />
              Hoạt động Đoàn – Hội đã đăng ký (
              <span className="tabular-nums">{myRegisteredCampaigns.length}</span>)
            </h3>

            {myRegisteredCampaigns.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Bạn chưa đăng ký chiến dịch tình nguyện nào. Xem các đợt tuyển lực lượng ở tab Đoàn – Hội!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myRegisteredCampaigns.map((camp) => (
                  <div key={camp.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{camp.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {camp.timeRange} · {camp.location}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#00A859] whitespace-nowrap">
                      Đã xác nhận
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
