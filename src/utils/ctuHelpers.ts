export interface EmailValidationResult {
  valid: boolean;
  role: 'student' | 'officer' | null;
  extractedMssv: string;
  error?: string;
}

/**
 * Validates CTU email format (@student.ctu.edu.vn or @ctu.edu.vn)
 * and extracts Student ID (MSSV) like B2201234 from `anb2201234@student.ctu.edu.vn`.
 */
export function validateCtuEmail(rawEmail: string): EmailValidationResult {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return {
      valid: false,
      role: null,
      extractedMssv: '',
      error: 'Vui lòng nhập email do Trường Đại học Cần Thơ cấp.',
    };
  }

  const emailRegex = /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!emailRegex.test(email)) {
    return {
      valid: false,
      role: null,
      extractedMssv: '',
      error: 'Định dạng email không hợp lệ.',
    };
  }

  const [localPart, domain] = email.split('@');

  if (domain === 'student.ctu.edu.vn') {
    // Match standard CTU student codes e.g. b2201234, c2300123, m2400111, d2100099
    const mssvMatch = localPart.match(/([bcmdp]\d{7})$/i) || localPart.match(/([bcmdp]\d{6,8})/i);
    const extractedMssv = mssvMatch ? mssvMatch[1].toUpperCase() : '';
    return {
      valid: true,
      role: 'student',
      extractedMssv,
    };
  }

  if (domain === 'ctu.edu.vn') {
    return {
      valid: true,
      role: 'officer',
      extractedMssv: 'CB-' + localPart.slice(0, 6).toUpperCase(),
    };
  }

  if (domain === 'gmail.com' || domain === 'yahoo.com' || domain === 'outlook.com') {
    return {
      valid: false,
      role: null,
      extractedMssv: '',
      error: `Không chấp nhận email cá nhân (@${domain}). Vui lòng dùng email @student.ctu.edu.vn hoặc @ctu.edu.vn.`,
    };
  }

  return {
    valid: false,
    role: null,
    extractedMssv: '',
    error: 'Chỉ chấp nhận email sinh viên @student.ctu.edu.vn hoặc cán bộ @ctu.edu.vn.',
  };
}

/**
 * Masks phone number e.g. 0912345789 -> 0912.xxx.789
 */
export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return '09xx.xxx.xxx';
  const head = digits.slice(0, 4);
  const tail = digits.slice(-3);
  return `${head}.xxx.${tail}`;
}

/**
 * Formats full Vietnamese phone cleanly: 0912.345.789
 */
export function formatPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 7)}.${digits.slice(7)}`;
  }
  return phone;
}

export function formatRelativeVi(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

export function generateSixDigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const STORAGE_KEYS = {
  CURRENT_USER: 'ctuhg_current_user_v1',
  USERS_DB: 'ctuhg_users_db_v1',
  CARPOOLS: 'ctuhg_carpools_v1',
  SOS_ALERTS: 'ctuhg_sos_alerts_v1',
  LOCKETS: 'ctuhg_lockets_v1',
  CAMPAIGNS: 'ctuhg_campaigns_v1',
  NEWS: 'ctuhg_news_v1',
  MODERATION_CONFIG: 'ctuhg_moderation_config_v1',
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
