import { ModerationConfig, ModerationRecord, ModerationStatus } from '../types';

export const DEFAULT_MODERATION_CONFIG: ModerationConfig = {
  autoApproveVerifiedUsers: true,
  maxFuelShareVnd: 50000,
  autoHideReportThreshold: 2,
  blockExternalLinks: true,
};

const BLOCKED_KEYWORDS = [
  'cá độ',
  'tài xỉu',
  'vay nóng',
  'tín dụng đen',
  'bán dâm',
  'ma túy',
  'lừa đảo',
  'cờ bạc',
  'cho vay lãi',
  'sex',
  'casino',
  'bet88',
];

const SUSPICIOUS_COMMERCIAL_KEYWORDS = [
  'tuyển cộng tác viên thu nhập',
  'việc nhẹ lương cao',
  'kiếm tiền online',
  'inbox nhận quà',
  'bán sim',
  'cho thuê xe dịch vụ trọn gói',
];

const URL_REGEX = /(https?:\/\/[^\s]+|bit\.ly\/[^\s]+|tinyurl\.com\/[^\s]+)/i;

export interface ModerationDecision {
  allowedToPublish: boolean;
  status: ModerationStatus;
  reason: string;
  record: ModerationRecord;
}

function extractFuelAmountVnd(fuelShare: string): number | null {
  const lower = fuelShare.toLowerCase();
  if (lower.includes('miễn phí') || lower.includes('free') || lower.includes('0đ')) {
    return 0;
  }
  const digits = fuelShare.replace(/[^\d]/g, '');
  if (!digits) return null;
  const parsed = Number(digits);
  if (Number.isNaN(parsed)) return null;
  // Handle shorthand like "20k" -> 20000
  if (lower.includes('k') && parsed < 1000) {
    return parsed * 1000;
  }
  return parsed;
}

export function evaluateTextSafety(
  text: string,
  config: ModerationConfig
): { blocked: boolean; flagged: boolean; reason: string } {
  const normalized = text.toLowerCase();

  for (const word of BLOCKED_KEYWORDS) {
    if (normalized.includes(word)) {
      return {
        blocked: true,
        flagged: true,
        reason: `Phát hiện từ khóa vi phạm quy chế cộng đồng ("${word}").`,
      };
    }
  }

  if (config.blockExternalLinks && URL_REGEX.test(text)) {
    return {
      blocked: false,
      flagged: true,
      reason: 'Chứa liên kết ngoài cần hậu kiểm an toàn trước khi phổ biến rộng.',
    };
  }

  for (const phrase of SUSPICIOUS_COMMERCIAL_KEYWORDS) {
    if (normalized.includes(phrase)) {
      return {
        blocked: false,
        flagged: true,
        reason: `Nội dung có dấu hiệu quảng cáo thương mại ("${phrase}"), đưa vào hàng đợi hậu kiểm.`,
      };
    }
  }

  return { blocked: false, flagged: false, reason: '' };
}

export function evaluateCarpoolSubmission(params: {
  isVerifiedUser: boolean;
  pickupPoint: string;
  dropoffPoint: string;
  fuelShare: string;
  note: string;
  vehicleType: string;
  config: ModerationConfig;
}): ModerationDecision {
  const now = new Date().toISOString();
  const combinedText = `${params.pickupPoint} ${params.dropoffPoint} ${params.vehicleType} ${params.note}`;
  const safety = evaluateTextSafety(combinedText, params.config);

  if (safety.blocked) {
    return {
      allowedToPublish: false,
      status: 'hidden',
      reason: safety.reason,
      record: {
        status: 'hidden',
        reason: safety.reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  const fuelVnd = extractFuelAmountVnd(params.fuelShare);
  if (fuelVnd !== null && fuelVnd > params.config.maxFuelShareVnd) {
    const reason = `Mức chia xăng (${fuelVnd.toLocaleString('vi-VN')}đ) vượt ngưỡng phi lợi nhuận ${params.config.maxFuelShareVnd.toLocaleString('vi-VN')}đ/chuyến 40km · Đưa vào hậu kiểm.`;
    return {
      allowedToPublish: true,
      status: 'flagged',
      reason,
      record: {
        status: 'flagged',
        reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  if (safety.flagged) {
    return {
      allowedToPublish: true,
      status: 'flagged',
      reason: safety.reason,
      record: {
        status: 'flagged',
        reason: safety.reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  if (params.config.autoApproveVerifiedUsers && params.isVerifiedUser) {
    const reason = 'Phê duyệt tự động: Tài khoản CTU đã xác thực, thông tin tuyến và mức chia xăng hợp lệ.';
    return {
      allowedToPublish: true,
      status: 'auto_approved',
      reason,
      record: {
        status: 'auto_approved',
        reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  const fallbackReason = 'Chờ hậu kiểm duyệt do chế độ phê duyệt tự động đang tạm tắt.';
  return {
    allowedToPublish: true,
    status: 'flagged',
    reason: fallbackReason,
    record: {
      status: 'flagged',
      reason: fallbackReason,
      checkedAt: now,
      reports: [],
    },
  };
}

export function evaluateLocketSubmission(params: {
  isVerifiedUser: boolean;
  caption: string;
  locationTag: string;
  config: ModerationConfig;
}): ModerationDecision {
  const now = new Date().toISOString();
  const safety = evaluateTextSafety(`${params.caption} ${params.locationTag}`, params.config);

  if (safety.blocked) {
    return {
      allowedToPublish: false,
      status: 'hidden',
      reason: safety.reason,
      record: {
        status: 'hidden',
        reason: safety.reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  if (safety.flagged) {
    return {
      allowedToPublish: true,
      status: 'flagged',
      reason: safety.reason,
      record: {
        status: 'flagged',
        reason: safety.reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  if (params.config.autoApproveVerifiedUsers && params.isVerifiedUser) {
    const reason = 'Phê duyệt tự động: Ảnh và trạng thái từ sinh viên CTU hợp lệ.';
    return {
      allowedToPublish: true,
      status: 'auto_approved',
      reason,
      record: {
        status: 'auto_approved',
        reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  const fallbackReason = 'Đã đăng và đưa vào danh sách hậu kiểm của Ban quản trị CSHG.';
  return {
    allowedToPublish: true,
    status: 'flagged',
    reason: fallbackReason,
    record: {
      status: 'flagged',
      reason: fallbackReason,
      checkedAt: now,
      reports: [],
    },
  };
}

export function evaluateSosSubmission(params: {
  isVerifiedUser: boolean;
  locationText: string;
  note: string;
  config: ModerationConfig;
}): ModerationDecision {
  const now = new Date().toISOString();
  const safety = evaluateTextSafety(`${params.locationText} ${params.note}`, params.config);

  if (safety.blocked) {
    return {
      allowedToPublish: false,
      status: 'hidden',
      reason: safety.reason,
      record: {
        status: 'hidden',
        reason: safety.reason,
        checkedAt: now,
        reports: [],
      },
    };
  }

  // SOS alerts from verified students are always fast-tracked auto-approved for safety
  const reason = params.isVerifiedUser
    ? 'Phê duyệt khẩn cấp tự động: Tín hiệu SOS từ sinh viên CTU xác thực.'
    : 'Phát tín hiệu SOS kèm hậu kiểm định danh.';
  return {
    allowedToPublish: true,
    status: 'auto_approved',
    reason,
    record: {
      status: 'auto_approved',
      reason,
      checkedAt: now,
      reports: [],
    },
  };
}
