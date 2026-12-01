import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import {
  CarpoolPost,
  RideDirection,
  RidePostType,
  SosAlert,
  StudentUser,
} from '../types';
import { ReportModal } from './ReportModal';
import {
  formatPhoneNumber,
  formatRelativeVi,
  maskPhoneNumber,
} from '../utils/ctuHelpers';

interface CarpoolSosTabProps {
  currentUser: StudentUser;
  carpools: CarpoolPost[];
  sosAlerts: SosAlert[];
  onCreateCarpool: (post: Omit<CarpoolPost, 'id' | 'createdAt' | 'matchedUserIds'>) => void;
  onToggleMatchCarpool: (rideId: string) => void;
  onOpenSosModal: () => void;
  onAssistSos: (sosId: string) => void;
  onResolveSos: (sosId: string) => void;
  onReportCarpool: (rideId: string, reason: string) => void;
}

const PICKUP_PRESETS_CT = [
  'Cổng A Khu II (Đường 3/2)',
  'Cổng B Khu II / KTX B',
  'Bến xe Trung tâm Cần Thơ',
  'Vòng xoay Cái Răng',
];

const PICKUP_PRESETS_HG = [
  'Cổng chính CSHG Hòa An',
  'Ký túc xá CSHG Hòa An',
  'Sảnh Giảng đường A CSHG',
  'Ngã ba Cái Tắc',
];

export const CarpoolSosTab: React.FC<CarpoolSosTabProps> = ({
  currentUser,
  carpools,
  sosAlerts,
  onCreateCarpool,
  onToggleMatchCarpool,
  onOpenSosModal,
  onAssistSos,
  onResolveSos,
  onReportCarpool,
}) => {
  const [directionFilter, setDirectionFilter] = useState<'all' | RideDirection>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | RidePostType>('all');
  const [searchText, setSearchText] = useState('');
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<CarpoolPost | null>(null);

  // Create Carpool Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newType, setNewType] = useState<RidePostType>('offer');
  const [newDirection, setNewDirection] = useState<RideDirection>('ct_to_hg');
  const [departureDate, setDepartureDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [departureTime, setDepartureTime] = useState('06:30');
  const [pickupPoint, setPickupPoint] = useState('Cổng A Khu II (Đường 3/2)');
  const [dropoffPoint, setDropoffPoint] = useState('Cổng chính CSHG Hòa An');
  const [vehicleType, setVehicleType] = useState('Xe máy (Vision / Wave)');
  const [totalSeats, setTotalSeats] = useState(1);
  const [fuelShare, setFuelShare] = useState('20.000đ');
  const [note, setNote] = useState('');

  const activeSosList = useMemo(
    () => sosAlerts.filter((s) => s.status !== 'resolved'),
    [sosAlerts]
  );

  const filteredCarpools = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return carpools.filter((ride) => {
      const modStatus = ride.moderation?.status;
      if (modStatus === 'hidden' && ride.authorId !== currentUser.id && currentUser.role !== 'officer') {
        return false;
      }
      if (directionFilter !== 'all' && ride.direction !== directionFilter) return false;
      if (typeFilter !== 'all' && ride.type !== typeFilter) return false;
      if (q) {
        const hay = `${ride.pickupPoint} ${ride.dropoffPoint} ${ride.authorName} ${ride.vehicleType} ${ride.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [carpools, directionFilter, typeFilter, searchText, currentUser.id, currentUser.role]);

  // Schedule match indicator from user profile
  const recommendedCount = useMemo(() => {
    if (!currentUser.schedule.daysAtCshg.length) return 0;
    return carpools.filter((r) => {
      if (r.availableSeats <= 0) return false;
      if (currentUser.schedule.preferredDirection === 'to_hg') return r.direction === 'ct_to_hg';
      if (currentUser.schedule.preferredDirection === 'to_ct') return r.direction === 'hg_to_ct';
      return true;
    }).length;
  }, [carpools, currentUser.schedule]);

  const handleDirectionSelectInModal = (dir: RideDirection) => {
    setNewDirection(dir);
    if (dir === 'ct_to_hg') {
      setPickupPoint('Cổng A Khu II (Đường 3/2)');
      setDropoffPoint('Cổng chính CSHG Hòa An');
    } else {
      setPickupPoint('Ký túc xá CSHG Hòa An');
      setDropoffPoint('Cổng A Khu II (Đường 3/2)');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupPoint.trim() || !dropoffPoint.trim()) return;

    onCreateCarpool({
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      authorMssv: currentUser.mssv,
      authorMajor: currentUser.majorCohort,
      authorPhone: currentUser.phone,
      authorVerified: currentUser.isVerified,
      type: newType,
      direction: newDirection,
      departureDate,
      departureTime,
      pickupPoint: pickupPoint.trim(),
      dropoffPoint: dropoffPoint.trim(),
      vehicleType: newType === 'request' ? 'Tìm xe đi ké' : vehicleType.trim() || 'Xe máy',
      totalSeats: newType === 'request' ? 1 : totalSeats,
      availableSeats: newType === 'request' ? 1 : totalSeats,
      fuelShare: fuelShare.trim() || 'Thỏa thuận',
      note: note.trim() || 'Đi đúng giờ, trao đổi thêm qua Zalo sau khi ghép chuyến.',
    });

    setShowCreateModal(false);
    setNote('');
  };

  const handleCopyPhone = (id: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* ACTIVE SOS RESCUE PANEL */}
      <section aria-label="Cứu hộ SOS tuyến 40km">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              Cứu hộ khẩn cấp QL1A / QL61
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Hỗ trợ sinh viên thủng lốp, hết xăng, hỏng xe giữa đoạn Cần Thơ – Hậu Giang
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSosModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            Phát tín hiệu SOS Xe Cộ
          </button>
        </div>

        {activeSosList.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {activeSosList.map((sos) => {
              const isRequester = sos.requesterId === currentUser.id;
              const isHelper = sos.helperId === currentUser.id;
              const isAssisting = sos.status === 'assisting';

              return (
                <div
                  key={sos.id}
                  className={`rounded-2xl p-4 border transition-colors ${
                    isAssisting
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-red-50/70 border-red-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <span>{sos.requesterName}</span>
                        {sos.requesterVerified && (
                          <BadgeCheck className="w-4 h-4 text-[#0054A6]" aria-label="Đã xác thực CTU" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <span className="font-mono-tabular">{sos.requesterMssv}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={isAssisting ? 'text-amber-700 font-semibold' : 'text-red-700 font-semibold'}>
                          {isAssisting ? 'Đang có bạn hỗ trợ' : 'Cần cứu hộ ngay'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatRelativeVi(sos.createdAt)}</span>
                      </p>
                    </div>
                    <span className="text-xs font-bold text-red-700 whitespace-nowrap">
                      {sos.issueType}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-800">
                    <p className="font-semibold flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{sos.locationText}</span>
                    </p>
                    {sos.note && <p className="text-xs text-slate-600 pl-6">{sos.note}</p>}
                  </div>

                  <div className="mt-4 pt-3 border-t border-red-200/70 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="text-xs text-slate-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-mono-tabular font-semibold">
                        {isRequester || isHelper
                          ? formatPhoneNumber(sos.requesterPhone)
                          : maskPhoneNumber(sos.requesterPhone)}
                      </span>
                      {!isRequester && !isHelper && (
                        <span className="text-slate-500">(Mở khóa khi nhận hỗ trợ)</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {sos.status === 'open' && !isRequester && (
                        <button
                          type="button"
                          onClick={() => onAssistSos(sos.id)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Tôi đang ở gần - Nhận hỗ trợ
                        </button>
                      )}

                      {isAssisting && (
                        <span className="text-xs font-semibold text-amber-800">
                          Người hỗ trợ: {sos.helperName} ({formatPhoneNumber(sos.helperPhone || '')})
                        </span>
                      )}

                      {(isRequester || isHelper) && (
                        <button
                          type="button"
                          onClick={() => onResolveSos(sos.id)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Đã xử lý an toàn
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#00A859] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Tuyến QL1A – QL61 hiện chưa ghi nhận ca cầu cứu nào
                </p>
                <p className="text-xs text-slate-500">
                  Nếu xe gặp sự cố giữa đường, hãy bấm nút SOS để kết nối đội phản ứng nhanh và bạn đồng hành gần nhất.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* CARPOOLING FEED SECTION */}
      <section aria-label="Bảng tin ghép xe Cần Thơ - Hậu Giang" className="space-y-4">
        {/* Smart Schedule Banner */}
        {currentUser.schedule.daysAtCshg.length > 0 && (
          <div className="rounded-2xl bg-white border border-[#0054A6]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0054A6]/10 text-[#0054A6] flex items-center justify-center shrink-0 mt-0.5">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Gợi ý theo lịch học tại Hòa An ({currentUser.schedule.daysAtCshg.join(', ')})
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Hiện có <span className="font-bold text-[#0054A6] tabular-nums">{recommendedCount}</span> chuyến phù hợp tuyến đường của bạn · {currentUser.schedule.note}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Đăng tin ghép xe
            </button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Direction Segmented Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              <button
                type="button"
                onClick={() => setDirectionFilter('all')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  directionFilter === 'all'
                    ? 'bg-white text-[#0054A6] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả tuyến ({carpools.length})
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter('ct_to_hg')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  directionFilter === 'ct_to_hg'
                    ? 'bg-white text-[#0054A6] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khu II → CSHG
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter('hg_to_ct')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  directionFilter === 'hg_to_ct'
                    ? 'bg-white text-[#0054A6] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                CSHG → Khu II
              </button>
            </div>

            {/* Role Filter + Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('offer')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === 'offer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Có xe
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('request')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === 'request' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Tìm xe ké
                </button>
              </div>

              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm điểm đón, Cái Tắc, KTX..."
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20 focus:border-[#0054A6]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Carpool List Grid */}
        {filteredCarpools.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Không tìm thấy chuyến đi nào khớp bộ lọc hiện tại
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Bạn có thể xóa từ khóa tìm kiếm hoặc đăng chuyến đi mới để rủ bạn cùng khoa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredCarpools.map((ride) => {
              const isAuthor = ride.authorId === currentUser.id;
              const isMatched = ride.matchedUserIds.includes(currentUser.id);
              const isPhoneUnlocked = isAuthor || isMatched;
              const isFull = ride.availableSeats <= 0 && !isMatched;

              return (
                <article
                  key={ride.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-[#0054A6]/35 transition-colors"
                >
                  <div className="space-y-3.5">
                    {/* Author & Metadata Header (Zero-pill discipline) */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-bold text-slate-900">
                            {ride.authorName}
                          </h3>
                          {ride.authorVerified && (
                            <BadgeCheck
                              className="w-4 h-4 text-[#0054A6] shrink-0"
                              aria-label="Đã xác thực CTU"
                            />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono-tabular">{ride.authorMssv}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{ride.authorMajor}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatRelativeVi(ride.createdAt)}</span>
                        </p>
                      </div>

                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          ride.type === 'offer' ? 'text-[#00A859]' : 'text-[#0054A6]'
                        }`}
                      >
                        {ride.type === 'offer' ? 'Có xe tìm bạn' : 'Tìm xe đi ké'}
                      </span>
                    </div>

                    {/* Route Block */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#0054A6]">
                        <span>
                          {ride.direction === 'ct_to_hg'
                            ? 'Khu II Cần Thơ → CSHG Hòa An (40km)'
                            : 'CSHG Hòa An → Khu II Cần Thơ (40km)'}
                        </span>
                        <span className="font-mono-tabular text-slate-700 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {ride.departureTime} · {ride.departureDate.slice(5).split('-').reverse().join('/')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span className="truncate">{ride.pickupPoint}</span>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{ride.dropoffPoint}</span>
                      </div>
                    </div>

                    {/* Details Line */}
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 block">Phương tiện</span>
                        <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                          {ride.vehicleType}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Chia sẻ xăng</span>
                        <span className="font-semibold text-[#00A859] tabular-nums mt-0.5 block truncate">
                          {ride.fuelShare}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Chỗ trống</span>
                        <span className="font-semibold text-slate-900 font-mono-tabular mt-0.5 block">
                          {ride.availableSeats}/{ride.totalSeats} chỗ
                        </span>
                      </div>
                    </div>

                    {ride.note && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Ghi chú: {ride.note}
                      </p>
                    )}

                    {ride.moderation?.status === 'flagged' && (
                      <p className="text-[11px] font-semibold text-amber-700">
                        Lưu ý hậu kiểm: {ride.moderation.reason}
                      </p>
                    )}
                    {ride.moderation?.status === 'hidden' && (
                      <p className="text-[11px] font-semibold text-red-700">
                        Tin này đang tạm ẩn chờ hậu kiểm duyệt.
                      </p>
                    )}
                  </div>

                  {/* Footer: Masked/Unlocked Contact + Action Button */}
                  <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Phone className={`w-4 h-4 ${isPhoneUnlocked ? 'text-[#00A859]' : 'text-slate-400'}`} />
                      <div>
                        <span className="font-mono-tabular text-sm font-bold text-slate-900 block leading-none">
                          {isPhoneUnlocked
                            ? formatPhoneNumber(ride.authorPhone)
                            : maskPhoneNumber(ride.authorPhone)}
                        </span>
                        <span className="text-[11px] text-slate-500 mt-0.5 block">
                          {isPhoneUnlocked
                            ? 'Đã mở khóa SĐT / Zalo'
                            : 'Che bảo mật · Mở khi ghép chuyến'}
                        </span>
                      </div>
                      {isPhoneUnlocked && (
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(ride.id, ride.authorPhone)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          {copiedPhoneId === ride.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#00A859]" />
                              Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Chép
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!isAuthor && (
                        <button
                          type="button"
                          onClick={() => setReportTarget(ride)}
                          title="Báo cáo hậu kiểm"
                          aria-label="Báo cáo hậu kiểm"
                          className="min-h-[44px] min-w-[40px] px-2.5 rounded-xl border border-slate-200 hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-700 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {isAuthor ? (
                        <span className="text-xs font-semibold text-[#0054A6] px-3 py-2 bg-[#0054A6]/8 rounded-xl">
                          Tin bạn đã đăng ({ride.matchedUserIds.length} đã ghép)
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() => onToggleMatchCarpool(ride.id)}
                          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isMatched
                              ? 'bg-emerald-50 text-[#00A859] border border-[#00A859]/30 hover:bg-emerald-100'
                              : isFull
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-[#0054A6] hover:bg-[#004488] text-white'
                          }`}
                        >
                          {isMatched
                            ? 'Đã ghép chuyến (Hủy)'
                            : isFull
                            ? 'Đã đủ chỗ'
                            : ride.type === 'offer'
                            ? 'Đặt chỗ / Ghép chuyến'
                            : 'Nhận chở / Ghép chuyến'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* CREATE CARPOOL MODAL / BOTTOM SHEET */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Đăng tin ghép xe mới"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Đăng tin ghép xe 40km</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {/* Type */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setNewType('offer')}
                  className={`min-h-[42px] rounded-lg text-xs font-bold cursor-pointer ${
                    newType === 'offer'
                      ? 'bg-white text-[#00A859] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Có xe (Tìm người đi chung)
                </button>
                <button
                  type="button"
                  onClick={() => setNewType('request')}
                  className={`min-h-[42px] rounded-lg text-xs font-bold cursor-pointer ${
                    newType === 'request'
                      ? 'bg-white text-[#0054A6] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Tìm xe đi ké
                </button>
              </div>

              {/* Direction */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chiều di chuyển
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDirectionSelectInModal('ct_to_hg')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      newDirection === 'ct_to_hg'
                        ? 'border-[#0054A6] bg-[#0054A6]/8 text-[#0054A6]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    Khu II Cần Thơ → CSHG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectionSelectInModal('hg_to_ct')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      newDirection === 'hg_to_ct'
                        ? 'border-[#0054A6] bg-[#0054A6]/8 text-[#0054A6]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    CSHG → Khu II Cần Thơ
                  </button>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày khởi hành
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Giờ xuất phát
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Pickup & Dropoff */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Điểm đón
                </label>
                <input
                  type="text"
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-200"
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(newDirection === 'ct_to_hg' ? PICKUP_PRESETS_CT : PICKUP_PRESETS_HG).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPickupPoint(p)}
                        className="text-[11px] px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Điểm trả
                </label>
                <input
                  type="text"
                  value={dropoffPoint}
                  onChange={(e) => setDropoffPoint(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-200"
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(newDirection === 'ct_to_hg' ? PICKUP_PRESETS_HG : PICKUP_PRESETS_CT).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDropoffPoint(p)}
                        className="text-[11px] px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Vehicle, Seats, Fuel */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {newType === 'offer' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Loại xe
                      </label>
                      <div className="relative">
                        <Car className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={vehicleType}
                          onChange={(e) => setVehicleType(e.target.value)}
                          className="w-full min-h-[44px] pl-9 pr-2.5 py-2 text-sm rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Số chỗ trống
                      </label>
                      <div className="relative">
                        <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={totalSeats}
                          onChange={(e) => setTotalSeats(Number(e.target.value))}
                          className="w-full min-h-[44px] pl-9 pr-2.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                        >
                          <option value={1}>1 chỗ (Xe máy)</option>
                          <option value={2}>2 chỗ (Ô tô)</option>
                          <option value={3}>3 chỗ (Ô tô)</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div className={newType === 'request' ? 'sm:col-span-3' : ''}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chia sẻ tiền xăng
                  </label>
                  <input
                    type="text"
                    value={fuelShare}
                    onChange={(e) => setFuelShare(e.target.value)}
                    placeholder="VD: 20.000đ hoặc Miễn phí"
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú thêm
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Có sẵn nón bảo hiểm, chạy tốc độ vừa phải..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Đăng chuyến đi lên bảng tin
              </button>
            </form>
          </div>
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportTarget)}
        targetTitle={
          reportTarget
            ? `${reportTarget.authorName}: ${reportTarget.pickupPoint} → ${reportTarget.dropoffPoint}`
            : ''
        }
        onClose={() => setReportTarget(null)}
        onSubmitReport={(reason) => {
          if (reportTarget) {
            onReportCarpool(reportTarget.id, reason);
          }
        }}
      />
    </div>
  );
};
