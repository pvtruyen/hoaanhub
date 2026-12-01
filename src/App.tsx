import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  Car,
  CheckCircle2,
  Flag,
  MapPin,
  User,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CarpoolSosTab } from './components/CarpoolSosTab';
import { LocketTab } from './components/LocketTab';
import { ProfileTab } from './components/ProfileTab';
import { SosModal } from './components/SosModal';
import { UnionNewsTab } from './components/UnionNewsTab';
import {
  INITIAL_CAMPAIGNS,
  INITIAL_CARPOOLS,
  INITIAL_LOCKETS,
  INITIAL_NEWS,
  INITIAL_SOS_ALERTS,
  INITIAL_USERS,
} from './data/mockData';
import {
  AppTab,
  CampusNews,
  CarpoolPost,
  LocketMoment,
  LocketReactionType,
  ModerationConfig,
  ModerationReport,
  ModerationStatus,
  SosAlert,
  SosIssueType,
  StudentUser,
  StudySchedule,
  VolunteerCampaign,
} from './types';
import { loadFromStorage, STORAGE_KEYS } from './utils/ctuHelpers';
import {
  DEFAULT_MODERATION_CONFIG,
  evaluateCarpoolSubmission,
  evaluateLocketSubmission,
  evaluateSosSubmission,
  evaluateTextSafety,
} from './utils/moderationEngine';
import { pruneAppData, safeSaveWithQuotaRecovery } from './utils/storageManager';
import {
  checkVercelHealth,
  pullVercelCloudState,
  pushVercelCloudState,
  VercelHealthStatus,
} from './utils/vercelSync';

export default function App() {
  const [usersDb, setUsersDb] = useState<StudentUser[]>(() =>
    loadFromStorage<StudentUser[]>(STORAGE_KEYS.USERS_DB, INITIAL_USERS)
  );
  const [currentUser, setCurrentUser] = useState<StudentUser | null>(() =>
    loadFromStorage<StudentUser | null>(STORAGE_KEYS.CURRENT_USER, null)
  );
  const [moderationConfig, setModerationConfig] = useState<ModerationConfig>(() =>
    loadFromStorage<ModerationConfig>(
      STORAGE_KEYS.MODERATION_CONFIG,
      DEFAULT_MODERATION_CONFIG
    )
  );
  const [carpools, setCarpools] = useState<CarpoolPost[]>(() =>
    pruneAppData({
      carpools: loadFromStorage<CarpoolPost[]>(STORAGE_KEYS.CARPOOLS, INITIAL_CARPOOLS),
      lockets: [],
      sosAlerts: [],
    }).carpools
  );
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>(() =>
    pruneAppData({
      carpools: [],
      lockets: [],
      sosAlerts: loadFromStorage<SosAlert[]>(STORAGE_KEYS.SOS_ALERTS, INITIAL_SOS_ALERTS),
    }).sosAlerts
  );
  const [lockets, setLockets] = useState<LocketMoment[]>(() =>
    pruneAppData({
      carpools: [],
      lockets: loadFromStorage<LocketMoment[]>(STORAGE_KEYS.LOCKETS, INITIAL_LOCKETS),
      sosAlerts: [],
    }).lockets
  );
  const [campaigns, setCampaigns] = useState<VolunteerCampaign[]>(() =>
    loadFromStorage<VolunteerCampaign[]>(STORAGE_KEYS.CAMPAIGNS, INITIAL_CAMPAIGNS)
  );
  const [newsList] = useState<CampusNews[]>(() =>
    loadFromStorage<CampusNews[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS)
  );

  const [activeTab, setActiveTab] = useState<AppTab>('carpool');
  const [showSosModal, setShowSosModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [storageRefreshTick, setStorageRefreshTick] = useState(0);
  const [vercelStatus, setVercelStatus] = useState<VercelHealthStatus | null>(null);
  const [isSyncingVercel, setIsSyncingVercel] = useState(false);

  const autoQuotaCleanup = () => {
    const pruned = pruneAppData({ carpools, lockets, sosAlerts });
    setCarpools(pruned.carpools.slice(0, 25));
    setLockets(pruned.lockets.slice(0, 15));
    setSosAlerts(pruned.sosAlerts.filter((s) => s.status !== 'resolved'));
  };

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.USERS_DB, usersDb, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [usersDb]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.CURRENT_USER, currentUser, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [currentUser]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.CARPOOLS, carpools, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [carpools]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.SOS_ALERTS, sosAlerts, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [sosAlerts]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.LOCKETS, lockets, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [lockets]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.CAMPAIGNS, campaigns, autoQuotaCleanup);
    setStorageRefreshTick((t) => t + 1);
  }, [campaigns]);

  useEffect(() => {
    safeSaveWithQuotaRecovery(STORAGE_KEYS.MODERATION_CONFIG, moderationConfig, autoQuotaCleanup);
  }, [moderationConfig]);

  // Check Vercel Serverless API & pull shared state if Vercel KV is attached
  useEffect(() => {
    let active = true;
    (async () => {
      const health = await checkVercelHealth();
      if (!active) return;
      setVercelStatus(health);
      if (health.cloudSyncEnabled) {
        const cloud = await pullVercelCloudState();
        if (!active || !cloud.state) return;
        if (Array.isArray(cloud.state.carpools) && cloud.state.carpools.length > 0) {
          setCarpools(cloud.state.carpools);
        }
        if (Array.isArray(cloud.state.lockets) && cloud.state.lockets.length > 0) {
          setLockets(cloud.state.lockets);
        }
        if (Array.isArray(cloud.state.sosAlerts) && cloud.state.sosAlerts.length > 0) {
          setSosAlerts(cloud.state.sosAlerts);
        }
        if (Array.isArray(cloud.state.campaigns) && cloud.state.campaigns.length > 0) {
          setCampaigns(cloud.state.campaigns);
        }
        if (cloud.state.moderationConfig) {
          setModerationConfig(cloud.state.moderationConfig);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Debounced background push to Vercel KV whenever shared collections change
  useEffect(() => {
    if (!vercelStatus?.cloudSyncEnabled) return;
    const timer = setTimeout(() => {
      void pushVercelCloudState({
        carpools,
        lockets,
        sosAlerts,
        campaigns,
        moderationConfig,
      });
    }, 650);
    return () => clearTimeout(timer);
  }, [
    vercelStatus?.cloudSyncEnabled,
    carpools,
    lockets,
    sosAlerts,
    campaigns,
    moderationConfig,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleAuthenticated = (user: StudentUser, isNewRegistration?: boolean) => {
    if (isNewRegistration) {
      setUsersDb((prev) => [user, ...prev.filter((u) => u.email !== user.email)]);
      showToast(`Chào mừng ${user.fullName} (${user.mssv})! Đã kích hoạt Tích xanh CTU.`);
    } else {
      showToast(`Đăng nhập thành công. Xin chào ${user.fullName}!`);
    }
    setCurrentUser(user);
    setActiveTab('carpool');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('carpool');
  };

  const handleResetDemoData = () => {
    setUsersDb(INITIAL_USERS);
    setCarpools(INITIAL_CARPOOLS);
    setSosAlerts(INITIAL_SOS_ALERTS);
    setLockets(INITIAL_LOCKETS);
    setCampaigns(INITIAL_CAMPAIGNS);
    if (currentUser) {
      const resetUser =
        INITIAL_USERS.find((u) => u.email === currentUser.email) || currentUser;
      setCurrentUser(resetUser);
    }
    showToast('Đã khôi phục toàn bộ dữ liệu mẫu CTU-HG Connect.');
  };

  // Carpool Handlers (with Automated Screening & Post-Moderation)
  const handleCreateCarpool = (
    payload: Omit<CarpoolPost, 'id' | 'createdAt' | 'matchedUserIds'>
  ) => {
    const decision = evaluateCarpoolSubmission({
      isVerifiedUser: payload.authorVerified,
      pickupPoint: payload.pickupPoint,
      dropoffPoint: payload.dropoffPoint,
      fuelShare: payload.fuelShare,
      note: payload.note,
      vehicleType: payload.vehicleType,
      config: moderationConfig,
    });

    if (!decision.allowedToPublish) {
      showToast(`Từ chối tự động: ${decision.reason}`);
      return;
    }

    const newRide: CarpoolPost = {
      ...payload,
      id: `ride-${Date.now()}`,
      matchedUserIds: [],
      createdAt: new Date().toISOString(),
      moderation: decision.record,
    };
    setCarpools((prev) => [newRide, ...prev]);

    if (decision.status === 'auto_approved') {
      showToast('Đã phê duyệt tự động & đăng tin ghép xe lên bảng tin!');
    } else {
      showToast(`Đã đăng kèm gắn cờ hậu kiểm: ${decision.reason}`);
    }
  };

  const handleToggleMatchCarpool = (rideId: string) => {
    if (!currentUser) return;
    setCarpools((prev) =>
      prev.map((ride) => {
        if (ride.id !== rideId) return ride;
        const alreadyMatched = ride.matchedUserIds.includes(currentUser.id);
        if (alreadyMatched) {
          showToast('Đã hủy ghép chuyến.');
          return {
            ...ride,
            availableSeats: Math.min(ride.totalSeats, ride.availableSeats + 1),
            matchedUserIds: ride.matchedUserIds.filter((id) => id !== currentUser.id),
          };
        }
        if (ride.availableSeats <= 0) return ride;
        showToast(`Ghép chuyến thành công! Đã mở khóa SĐT/Zalo của ${ride.authorName}.`);
        return {
          ...ride,
          availableSeats: ride.availableSeats - 1,
          matchedUserIds: [...ride.matchedUserIds, currentUser.id],
        };
      })
    );
  };

  // SOS Handlers
  const handleSubmitSos = (payload: {
    issueType: SosIssueType;
    locationText: string;
    phone: string;
    note: string;
  }) => {
    if (!currentUser) return;
    const decision = evaluateSosSubmission({
      isVerifiedUser: currentUser.isVerified,
      locationText: payload.locationText,
      note: payload.note,
      config: moderationConfig,
    });

    if (!decision.allowedToPublish) {
      showToast(`Không thể gửi tín hiệu: ${decision.reason}`);
      return;
    }

    const newSos: SosAlert = {
      id: `sos-${Date.now()}`,
      requesterId: currentUser.id,
      requesterName: currentUser.fullName,
      requesterMssv: currentUser.mssv,
      requesterPhone: payload.phone,
      requesterVerified: currentUser.isVerified,
      issueType: payload.issueType,
      locationText: payload.locationText,
      note: payload.note,
      status: 'open',
      createdAt: new Date().toISOString(),
      moderation: decision.record,
    };
    setSosAlerts((prev) => [newSos, ...prev]);
    setActiveTab('carpool');
    showToast('Đã phê duyệt khẩn cấp & phát tín hiệu SOS Xe Cộ!');
  };

  const handleAssistSos = (sosId: string) => {
    if (!currentUser) return;
    setSosAlerts((prev) =>
      prev.map((sos) =>
        sos.id === sosId
          ? {
              ...sos,
              status: 'assisting',
              helperId: currentUser.id,
              helperName: currentUser.fullName,
              helperPhone: currentUser.phone,
            }
          : sos
      )
    );
    showToast('Cảm ơn bạn đã nhận hỗ trợ! Số điện thoại liên hệ đã được mở khóa.');
  };

  const handleResolveSos = (sosId: string) => {
    setSosAlerts((prev) =>
      prev.map((sos) =>
        sos.id === sosId
          ? { ...sos, status: 'resolved', resolvedAt: new Date().toISOString() }
          : sos
      )
    );
    showToast('Đã cập nhật trạng thái cứu hộ hoàn tất an toàn.');
  };

  // Locket Handlers (with Automated Screening)
  const handleCreateMoment = (
    payload: Omit<LocketMoment, 'id' | 'createdAt' | 'reactions' | 'replies' | 'userReacted'>
  ) => {
    const decision = evaluateLocketSubmission({
      isVerifiedUser: payload.authorVerified,
      caption: payload.caption,
      locationTag: payload.locationTag,
      config: moderationConfig,
    });

    if (!decision.allowedToPublish) {
      showToast(`Từ chối tự động: ${decision.reason}`);
      return;
    }

    const newMoment: LocketMoment = {
      ...payload,
      id: `locket-${Date.now()}`,
      reactions: { '❤️': 0, '😂': 0, '🔥': 0, '🛵': 0 },
      userReacted: [],
      replies: [],
      createdAt: new Date().toISOString(),
      moderation: decision.record,
    };
    setLockets((prev) => [newMoment, ...prev]);
    if (decision.status === 'auto_approved') {
      showToast('Đã phê duyệt tự động & chia sẻ lên Locket CSHG!');
    } else {
      showToast(`Đã đăng kèm chuyển hậu kiểm: ${decision.reason}`);
    }
  };

  const handleReactMoment = (momentId: string, emoji: LocketReactionType) => {
    setLockets((prev) =>
      prev.map((m) => {
        if (m.id !== momentId) return m;
        const already = m.userReacted?.includes(emoji);
        return {
          ...m,
          reactions: {
            ...m.reactions,
            [emoji]: already ? Math.max(0, (m.reactions[emoji] || 0) - 1) : (m.reactions[emoji] || 0) + 1,
          },
          userReacted: already
            ? (m.userReacted || []).filter((e) => e !== emoji)
            : [...(m.userReacted || []), emoji],
        };
      })
    );
  };

  const handleReplyMoment = (momentId: string, text: string) => {
    if (!currentUser) return;
    const safety = evaluateTextSafety(text, moderationConfig);
    if (safety.blocked) {
      showToast(`Phản hồi bị chặn tự động: ${safety.reason}`);
      return;
    }
    setLockets((prev) =>
      prev.map((m) => {
        if (m.id !== momentId) return m;
        return {
          ...m,
          replies: [
            ...m.replies,
            {
              id: `rep-${Date.now()}`,
              authorName: currentUser.fullName,
              authorMssv: currentUser.mssv,
              text,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      })
    );
  };

  // Volunteer Campaign Handler
  const handleToggleRegisterCampaign = (campaignId: string) => {
    if (!currentUser) return;
    setCampaigns((prev) =>
      prev.map((camp) => {
        if (camp.id !== campaignId) return camp;
        const already = camp.registeredUserIds.includes(currentUser.id);
        if (already) {
          showToast(`Đã hủy đăng ký "${camp.title}".`);
          return {
            ...camp,
            registeredCount: Math.max(0, camp.registeredCount - 1),
            registeredUserIds: camp.registeredUserIds.filter((id) => id !== currentUser.id),
          };
        }
        showToast(`Đăng ký thành công "${camp.title}"!`);
        return {
          ...camp,
          registeredCount: camp.registeredCount + 1,
          registeredUserIds: [...camp.registeredUserIds, currentUser.id],
        };
      })
    );
  };

  // Profile Schedule Update
  const handleUpdateSchedule = (schedule: StudySchedule) => {
    if (!currentUser) return;
    const updatedUser: StudentUser = { ...currentUser, schedule };
    setCurrentUser(updatedUser);
    setUsersDb((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    showToast('Đã cập nhật lịch học tại CSHG và gợi ý ghép xe!');
  };

  // Community Reporting & Officer Post-Moderation
  const buildUpdatedModeration = (
    existing: CarpoolPost['moderation'],
    report: ModerationReport
  ) => {
    const base = existing || {
      status: 'auto_approved' as ModerationStatus,
      reason: 'Phê duyệt tự động ban đầu.',
      checkedAt: new Date().toISOString(),
      reports: [],
    };
    const nextReports = [...base.reports, report];
    const shouldAutoHide = nextReports.length >= moderationConfig.autoHideReportThreshold;
    return {
      ...base,
      status: (shouldAutoHide ? 'hidden' : 'flagged') as ModerationStatus,
      reason: shouldAutoHide
        ? `Tự động tạm ẩn do đạt ngưỡng ${nextReports.length} báo cáo từ cộng đồng, chờ hậu kiểm.`
        : `Đã nhận báo cáo từ sinh viên và chuyển vào hàng đợi hậu kiểm.`,
      reports: nextReports,
    };
  };

  const handleReportCarpool = (rideId: string, reason: string) => {
    if (!currentUser) return;
    const report: ModerationReport = {
      id: `rep-${Date.now()}`,
      reporterName: currentUser.fullName,
      reporterMssv: currentUser.mssv,
      reason,
      createdAt: new Date().toISOString(),
    };
    setCarpools((prev) =>
      prev.map((r) =>
        r.id === rideId ? { ...r, moderation: buildUpdatedModeration(r.moderation, report) } : r
      )
    );
    showToast('Đã ghi nhận báo cáo và chuyển tin vào hàng đợi hậu kiểm!');
  };

  const handleReportMoment = (momentId: string, reason: string) => {
    if (!currentUser) return;
    const report: ModerationReport = {
      id: `rep-${Date.now()}`,
      reporterName: currentUser.fullName,
      reporterMssv: currentUser.mssv,
      reason,
      createdAt: new Date().toISOString(),
    };
    setLockets((prev) =>
      prev.map((m) =>
        m.id === momentId
          ? { ...m, moderation: buildUpdatedModeration(m.moderation, report) }
          : m
      )
    );
    showToast('Đã gửi báo cáo khoảnh khắc Locket vào hàng đợi hậu kiểm!');
  };

  const handleModerateItem = (
    kind: 'carpool' | 'locket' | 'sos',
    id: string,
    nextStatus: ModerationStatus,
    note?: string
  ) => {
    if (!currentUser) return;
    const applyUpdate = <T extends { id: string; createdAt: string; moderation?: CarpoolPost['moderation'] }>(
      item: T
    ): T => {
      if (item.id !== id) return item;
      const base = item.moderation || {
        status: 'auto_approved' as ModerationStatus,
        reason: '',
        checkedAt: item.createdAt,
        reports: [],
      };
      return {
        ...item,
        moderation: {
          ...base,
          status: nextStatus,
          reason: note || base.reason,
          checkedAt: new Date().toISOString(),
          reviewedBy: `${currentUser.fullName} (${currentUser.mssv})`,
        },
      };
    };

    if (kind === 'carpool') setCarpools((prev) => prev.map(applyUpdate));
    if (kind === 'locket') setLockets((prev) => prev.map(applyUpdate));
    if (kind === 'sos') setSosAlerts((prev) => prev.map(applyUpdate));

    showToast(
      nextStatus === 'hidden'
        ? 'Đã ẩn bài viết sau hậu kiểm.'
        : 'Đã hậu kiểm và xác nhận hiển thị bài viết.'
    );
  };

  const handleToggleRole = () => {
    if (!currentUser) return;
    const nextRole: StudentUser['role'] =
      currentUser.role === 'officer' ? 'student' : 'officer';
    const updatedUser: StudentUser = { ...currentUser, role: nextRole };
    setCurrentUser(updatedUser);
    setUsersDb((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    showToast(
      nextRole === 'officer'
        ? 'Đã bật chế độ Cán bộ Đoàn - Hội (Hậu kiểm duyệt).'
        : 'Đã chuyển về chế độ Sinh viên CTU.'
    );
  };

  const handleCleanupOldData = () => {
    const pruned = pruneAppData({ carpools, lockets, sosAlerts });
    // Also remove resolved SOS immediately when user runs manual cleanup
    const activeSosOnly = pruned.sosAlerts.filter((s) => s.status !== 'resolved');
    const resolvedRemoved = pruned.sosAlerts.length - activeSosOnly.length;
    setCarpools(pruned.carpools);
    setLockets(pruned.lockets);
    setSosAlerts(activeSosOnly);
    setStorageRefreshTick((t) => t + 1);
    showToast(
      `Đã tối ưu bộ nhớ: dọn ${pruned.removedCount + resolvedRemoved} bản ghi cũ/đã hoàn tất.`
    );
  };

  const handleImportBackupJson = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson);
      const data = parsed?.data || parsed;
      if (Array.isArray(data.CARPOOLS)) setCarpools(data.CARPOOLS);
      if (Array.isArray(data.LOCKETS)) setLockets(data.LOCKETS);
      if (Array.isArray(data.SOS_ALERTS)) setSosAlerts(data.SOS_ALERTS);
      if (Array.isArray(data.CAMPAIGNS)) setCampaigns(data.CAMPAIGNS);
      if (Array.isArray(data.USERS_DB)) setUsersDb(data.USERS_DB);
      showToast('Khôi phục dữ liệu từ bản sao lưu JSON thành công!');
    } catch {
      showToast('Tệp JSON sao lưu không hợp lệ.');
    }
  };

  const handleSyncWithVercel = async () => {
    setIsSyncingVercel(true);
    try {
      const health = await checkVercelHealth();
      setVercelStatus(health);
      if (!health.reachable) {
        showToast('Đang chạy cục bộ (localStorage). Deploy lên Vercel để kích hoạt API.');
        return;
      }
      if (!health.cloudSyncEnabled) {
        showToast('Đã kết nối Vercel API! Gắn Vercel KV hoặc Upstash Redis để bật đồng bộ đa thiết bị.');
        return;
      }
      const res = await pushVercelCloudState({
        carpools,
        lockets,
        sosAlerts,
        campaigns,
        moderationConfig,
      });
      if (res.saved) {
        showToast(`Đã đồng bộ dữ liệu lên Vercel KV (${health.region}) thành công!`);
      } else {
        showToast('Không thể đồng bộ lên Vercel KV lúc này.');
      }
    } finally {
      setIsSyncingVercel(false);
    }
  };

  if (!currentUser) {
    return <AuthScreen usersDb={usersDb} onAuthenticated={handleAuthenticated} />;
  }

  const firstName = currentUser.fullName.trim().split(' ').slice(-1)[0] || currentUser.fullName;
  const openSosCount = sosAlerts.filter((s) => s.status !== 'resolved').length;

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }> = [
    {
      id: 'carpool',
      label: 'Ghép xe & SOS',
      mobileLabel: 'Ghép xe',
      icon: Car,
      badgeCount: openSosCount > 0 ? openSosCount : undefined,
    },
    {
      id: 'locket',
      label: 'Locket CSHG',
      mobileLabel: 'Locket',
      icon: Camera,
    },
    {
      id: 'union',
      label: 'Đoàn - Hội',
      mobileLabel: 'Đoàn - Hội',
      icon: Flag,
    },
    {
      id: 'profile',
      label: 'Cá nhân',
      mobileLabel: 'Cá nhân',
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-[#00A859] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 xl:w-72 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0054A6] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
              CTU
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 block leading-tight">
                CTU-HG Connect
              </span>
              <span className="text-xs text-[#00A859] font-semibold block">
                Hòa An Hub · 40km
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-1.5" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0054A6] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badgeCount && (
                  <span
                    className={`font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md ${
                      active ? 'bg-white text-red-600' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.badgeCount} SOS
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4">
            <button
              type="button"
              onClick={() => setShowSosModal(true)}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              SOS Xe Cộ khẩn cấp
            </button>
          </div>
        </nav>

        {/* Sidebar Student Brief */}
        <div className="p-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900 truncate">
                {currentUser.fullName}
              </span>
              {currentUser.isVerified && (
                <BadgeCheck className="w-4 h-4 text-[#0054A6] shrink-0" />
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
              {currentUser.mssv} · Đã xác thực CTU
            </p>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 lg:pl-68 xl:pl-72 flex flex-col min-h-screen">
        {/* Sticky Compact Header (Mobile + Desktop) */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                Chào {firstName},
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 truncate">
                Tuyến Khu II Cần Thơ ↔ CSHG Hòa An (40km)
              </span>
            </div>
            <p className="sm:hidden text-[11px] text-slate-500 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 text-[#00A859] shrink-0" />
              Cần Thơ ↔ Hòa An · 40km
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSosModal(true)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>SOS Xe Cộ</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'carpool' && (
              <CarpoolSosTab
                currentUser={currentUser}
                carpools={carpools}
                sosAlerts={sosAlerts}
                onCreateCarpool={handleCreateCarpool}
                onToggleMatchCarpool={handleToggleMatchCarpool}
                onOpenSosModal={() => setShowSosModal(true)}
                onAssistSos={handleAssistSos}
                onResolveSos={handleResolveSos}
                onReportCarpool={handleReportCarpool}
              />
            )}

            {activeTab === 'locket' && (
              <LocketTab
                currentUser={currentUser}
                moments={lockets}
                onCreateMoment={handleCreateMoment}
                onReactMoment={handleReactMoment}
                onReplyMoment={handleReplyMoment}
                onReportMoment={handleReportMoment}
              />
            )}

            {activeTab === 'union' && (
              <UnionNewsTab
                currentUser={currentUser}
                newsList={newsList}
                campaigns={campaigns}
                carpools={carpools}
                lockets={lockets}
                sosAlerts={sosAlerts}
                moderationConfig={moderationConfig}
                onToggleRegisterCampaign={handleToggleRegisterCampaign}
                onUpdateModerationConfig={setModerationConfig}
                onModerateItem={handleModerateItem}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileTab
                currentUser={currentUser}
                carpools={carpools}
                sosAlerts={sosAlerts}
                campaigns={campaigns}
                storageRefreshTick={storageRefreshTick}
                vercelStatus={vercelStatus}
                isSyncingVercel={isSyncingVercel}
                onUpdateSchedule={handleUpdateSchedule}
                onToggleRole={handleToggleRole}
                onCleanupOldData={handleCleanupOldData}
                onImportBackupJson={handleImportBackupJson}
                onSyncWithVercel={() => void handleSyncWithVercel()}
                onLogout={handleLogout}
                onResetDemoData={handleResetDemoData}
              />
            )}
          </div>
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#0054A6]' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badgeCount && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                      {item.badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* GLOBAL SOS MODAL */}
      <SosModal
        isOpen={showSosModal}
        currentUser={currentUser}
        onClose={() => setShowSosModal(false)}
        onSubmitSos={handleSubmitSos}
      />
    </div>
  );
}
