export type AppTab = 'carpool' | 'locket' | 'union' | 'profile';

export type ModerationStatus = 'auto_approved' | 'flagged' | 'approved' | 'hidden';

export interface ModerationReport {
  id: string;
  reporterName: string;
  reporterMssv: string;
  reason: string;
  createdAt: string;
}

export interface ModerationRecord {
  status: ModerationStatus;
  reason: string;
  checkedAt: string;
  reviewedBy?: string;
  reports: ModerationReport[];
}

export interface ModerationConfig {
  autoApproveVerifiedUsers: boolean;
  maxFuelShareVnd: number; // e.g., 50000 VND for 40km route
  autoHideReportThreshold: number; // e.g., 2 reports triggers auto-hide for post-audit
  blockExternalLinks: boolean;
}

export interface StudySchedule {
  daysAtCshg: string[]; // ['T2', 'T3', 'T4', ...]
  note: string;
  preferredDirection: 'to_hg' | 'to_ct' | 'both';
}

export interface StudentUser {
  id: string;
  fullName: string;
  email: string;
  mssv: string;
  phone: string;
  majorCohort: string;
  password?: string;
  isVerified: boolean;
  role: 'student' | 'officer';
  schedule: StudySchedule;
  joinedAt: string;
}

export type RideDirection = 'ct_to_hg' | 'hg_to_ct';
export type RidePostType = 'offer' | 'request';

export interface CarpoolPost {
  id: string;
  authorId: string;
  authorName: string;
  authorMssv: string;
  authorMajor: string;
  authorPhone: string;
  authorVerified: boolean;
  type: RidePostType;
  direction: RideDirection;
  departureDate: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  pickupPoint: string;
  dropoffPoint: string;
  vehicleType: string;
  totalSeats: number;
  availableSeats: number;
  fuelShare: string;
  note: string;
  matchedUserIds: string[];
  createdAt: string;
  moderation?: ModerationRecord;
}

export type SosIssueType =
  | 'Thủng lốp / Xì bánh'
  | 'Hết xăng giữa đường'
  | 'Chết máy / Hư xe'
  | 'Hỗ trợ khẩn cấp khác';

export interface SosAlert {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterMssv: string;
  requesterPhone: string;
  requesterVerified: boolean;
  issueType: SosIssueType;
  locationText: string;
  note: string;
  status: 'open' | 'assisting' | 'resolved';
  helperId?: string;
  helperName?: string;
  helperPhone?: string;
  createdAt: string;
  resolvedAt?: string;
  moderation?: ModerationRecord;
}

export type LocketReactionType = '❤️' | '😂' | '🔥' | '🛵';

export interface LocketReply {
  id: string;
  authorName: string;
  authorMssv: string;
  text: string;
  createdAt: string;
}

export interface LocketMoment {
  id: string;
  authorId: string;
  authorName: string;
  authorMssv: string;
  authorMajor: string;
  authorVerified: boolean;
  imageUrl: string;
  caption: string; // max 60 chars
  locationTag: string;
  moodLabel: string;
  reactions: Record<LocketReactionType, number>;
  userReacted?: LocketReactionType[];
  replies: LocketReply[];
  createdAt: string;
  moderation?: ModerationRecord;
}

export type NewsCategory =
  | 'Tin Cơ Sở'
  | 'Đoàn Thanh Niên'
  | 'Hội Sinh Viên'
  | 'Học Vụ - Xe Buýt';

export interface CampusNews {
  id: string;
  category: NewsCategory;
  title: string;
  summary: string;
  content: string;
  authorOrg: string;
  publishedAt: string;
  isPinned?: boolean;
}

export interface VolunteerCampaign {
  id: string;
  title: string;
  organizer: string;
  category: 'Đoàn Thanh Niên' | 'Hội Sinh Viên' | 'Cơ sở Hậu Giang';
  timeRange: string;
  location: string;
  targetCount: number;
  registeredCount: number;
  benefits: string;
  description: string;
  registeredUserIds: string[];
}
