import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  GraduationCap,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { CAMPUS_HERO_IMAGE, DEMO_STUDENT_USER } from '../data/mockData';
import { StudentUser } from '../types';
import { generateSixDigitOtp, validateCtuEmail } from '../utils/ctuHelpers';

interface AuthScreenProps {
  usersDb: StudentUser[];
  onAuthenticated: (user: StudentUser, isNewRegistration?: boolean) => void;
}

const MAJOR_SUGGESTIONS = [
  'Kinh tế nông nghiệp - K48',
  'Công nghệ thông tin - K49',
  'Kỹ thuật phần mềm - K48',
  'Phát triển nông thôn - K49',
  'Công nghệ sinh học - K50',
  'Quản trị dịch vụ du lịch - K49',
];

export const AuthScreen: React.FC<AuthScreenProps> = ({ usersDb, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [regStep, setRegStep] = useState<1 | 2>(1);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Register state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [manualMssv, setManualMssv] = useState('');
  const [phone, setPhone] = useState('');
  const [majorCohort, setMajorCohort] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');

  // OTP state
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [showOtpToast, setShowOtpToast] = useState(false);

  const loginEmailCheck = useMemo(() => {
    if (!loginEmail.trim()) return null;
    return validateCtuEmail(loginEmail);
  }, [loginEmail]);

  const regEmailCheck = useMemo(() => {
    if (!regEmail.trim()) return null;
    return validateCtuEmail(regEmail);
  }, [regEmail]);

  const effectiveMssv = regEmailCheck?.extractedMssv || manualMssv.trim().toUpperCase();

  const handleQuickDemoLogin = () => {
    const demoAccount = usersDb.find((u) => u.email === DEMO_STUDENT_USER.email) || DEMO_STUDENT_USER;
    onAuthenticated(demoAccount, false);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const check = validateCtuEmail(loginEmail);
    if (!check.valid) {
      setLoginError(check.error || 'Email không hợp lệ.');
      return;
    }

    if (!loginPassword || loginPassword.length < 6) {
      setLoginError('Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).');
      return;
    }

    const normalizedEmail = loginEmail.trim().toLowerCase();
    const matchedUser = usersDb.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!matchedUser) {
      setLoginError(
        'Tài khoản email CTU này chưa đăng ký trên CTU-HG Connect. Vui lòng chuyển sang tab Đăng ký hoặc dùng thử tài khoản mẫu.'
      );
      return;
    }

    if (matchedUser.password && matchedUser.password !== loginPassword) {
      setLoginError('Mật khẩu chưa chính xác. (Gợi ý tài khoản mẫu: ctu123456)');
      return;
    }

    onAuthenticated(matchedUser, false);
  };

  const handleRegisterStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (fullName.trim().length < 3) {
      setRegError('Vui lòng nhập họ và tên đầy đủ.');
      return;
    }

    const check = validateCtuEmail(regEmail);
    if (!check.valid) {
      setRegError(check.error || 'Email sinh viên CTU không hợp lệ.');
      return;
    }

    const normalizedEmail = regEmail.trim().toLowerCase();
    if (usersDb.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      setRegError('Email này đã được đăng ký trước đó. Bạn có thể chuyển sang Đăng nhập.');
      return;
    }

    const finalMssv = check.extractedMssv || manualMssv.trim().toUpperCase();
    if (!finalMssv) {
      setRegError('Không tự động trích xuất được MSSV từ email. Vui lòng nhập MSSV (VD: B2201234).');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 9 || cleanPhone.length > 11) {
      setRegError('Vui lòng nhập số điện thoại/Zalo hợp lệ (9–11 chữ số) để liên hệ ghép xe và cứu hộ.');
      return;
    }

    if (!majorCohort.trim()) {
      setRegError('Vui lòng nhập Ngành học & Khóa (VD: Kinh tế nông nghiệp - K48).');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }

    const code = generateSixDigitOtp();
    setGeneratedOtp(code);
    setOtpInput('');
    setOtpError('');
    setShowOtpToast(true);
    setRegStep(2);
  };

  const handleResendOtp = () => {
    const code = generateSixDigitOtp();
    setGeneratedOtp(code);
    setOtpInput('');
    setOtpError('');
    setShowOtpToast(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');

    if (otpInput.trim() !== generatedOtp) {
      setOtpError('Mã OTP 6 số chưa khớp. Vui lòng kiểm tra thông báo OTP giả lập ở góc trên.');
      return;
    }

    const check = validateCtuEmail(regEmail);
    const newUser: StudentUser = {
      id: `stu-${Date.now()}`,
      fullName: fullName.trim(),
      email: regEmail.trim().toLowerCase(),
      mssv: effectiveMssv,
      phone: phone.replace(/\D/g, ''),
      majorCohort: majorCohort.trim(),
      password: regPassword,
      isVerified: true,
      role: check.role === 'officer' ? 'officer' : 'student',
      schedule: {
        daysAtCshg: ['T2', 'T3', 'T4'],
        note: 'Học tập tại Cơ sở Hậu Giang (Khu Hòa An)',
        preferredDirection: 'both',
      },
      joinedAt: new Date().toISOString(),
    };

    onAuthenticated(newUser, true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Simulated OTP Toast */}
      {showOtpToast && regStep === 2 && (
        <div
          role="status"
          className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[400px] z-50 bg-slate-900 text-white rounded-2xl p-4 shadow-xl border border-slate-700/80"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#00A859]/20 text-[#00A859] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Hộp thư CTU Mail (Mô phỏng)
                </p>
                <p className="text-sm font-semibold mt-0.5">
                  Mã xác thực OTP của bạn:{' '}
                  <span className="font-mono-tabular text-base font-bold text-[#34D399] tracking-wider ml-1">
                    {generatedOtp}
                  </span>
                </p>
                <p className="text-xs text-slate-400 mt-1 truncate max-w-[260px]">
                  Gửi đến: {regEmail.trim().toLowerCase()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOtpInput(generatedOtp)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#0054A6] hover:bg-[#004488] text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Điền nhanh
            </button>
          </div>
        </div>
      )}

      {/* Left Brand / Campus Visual Column */}
      <div className="relative lg:w-[46%] xl:w-[48%] bg-[#0054A6] text-white flex flex-col justify-between overflow-hidden min-h-[240px] lg:min-h-screen">
        <img
          src={CAMPUS_HERO_IMAGE}
          alt="Khuôn viên Trường Đại học Cần Thơ Cơ sở Hậu Giang (Khu Hòa An)"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#003468] via-[#0054A6]/80 to-[#0054A6]/70" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 flex flex-col justify-between h-full gap-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white text-[#0054A6] font-extrabold text-lg flex items-center justify-center shadow-sm">
                CTU
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight block leading-none">
                  CTU-HG Connect
                </span>
                <span className="text-xs text-blue-100/90 mt-1 block">
                  Hòa An Hub · Cơ sở Hậu Giang
                </span>
              </div>
            </div>

            <div className="mt-8 lg:mt-14 max-w-lg">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                Kết nối an toàn trên tuyến đường 40km Cần Thơ – Hòa An
              </h1>
              <p className="mt-3 text-sm sm:text-base text-blue-100/90 leading-relaxed">
                Cộng đồng nội bộ xác thực 100% bằng email sinh viên{' '}
                <span className="font-mono-tabular font-semibold text-white">
                  @student.ctu.edu.vn
                </span>
                . Ghép xe chia xăng, cứu hộ SOS xe máy, cập nhật Locket CSHG và hoạt động Đoàn – Hội.
              </p>
            </div>
          </div>

          <div className="hidden sm:grid grid-cols-3 gap-4 pt-6 border-t border-white/15">
            <div>
              <p className="text-lg font-bold tabular-nums">40 km</p>
              <p className="text-xs text-blue-100/80 mt-0.5">Tuyến Khu II ↔ Hòa An</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums">100%</p>
              <p className="text-xs text-blue-100/80 mt-0.5">Sinh viên xác thực CTU</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums">24/7</p>
              <p className="text-xs text-blue-100/80 mt-0.5">Kết nối SOS QL61 & QL1A</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-[460px]">
          {/* Quick Demo Banner */}
          <div className="mb-6 bg-white rounded-2xl border border-[#00A859]/30 p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#00A859]" />
                  Trải nghiệm ngay không cần đăng ký
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Vào bằng tài khoản mẫu Nguyễn Minh An (B2201234 · Đã xác thực)
                </p>
              </div>
              <button
                type="button"
                onClick={handleQuickDemoLogin}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Dùng thử nhanh với tài khoản sinh viên mẫu
              </button>
            </div>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            {/* Mode Switcher */}
            {!(mode === 'register' && regStep === 2) && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setLoginError('');
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#0054A6] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setRegStep(1);
                    setRegError('');
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#0054A6] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đăng ký mới
                </button>
              </div>
            )}

            {/* LOGIN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Đăng nhập cổng sinh viên</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Sử dụng email trường cấp (@student.ctu.edu.vn) để đảm bảo an toàn cộng đồng.
                  </p>
                </div>

                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email sinh viên / cán bộ CTU
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="vd: anb2201234@student.ctu.edu.vn"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                  {loginEmailCheck && !loginEmailCheck.valid && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{loginEmailCheck.error}</span>
                    </p>
                  )}
                  {loginEmailCheck?.valid && loginEmailCheck.extractedMssv && (
                    <p className="mt-1.5 text-xs text-[#00A859] font-medium flex items-center gap-1.5">
                      <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Email CTU hợp lệ · MSSV nhận diện:{' '}
                        <span className="font-mono-tabular font-bold">{loginEmailCheck.extractedMssv}</span>
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Nhập mật khẩu (tài khoản mẫu: ctu123456)"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Đăng nhập vào Hòa An Hub
                </button>

                <div className="pt-2 text-xs text-slate-500 flex items-center justify-between">
                  <span>Tài khoản mẫu: anb2201234@student.ctu.edu.vn</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail('anb2201234@student.ctu.edu.vn');
                      setLoginPassword('ctu123456');
                      setLoginError('');
                    }}
                    className="text-[#0054A6] font-semibold hover:underline cursor-pointer"
                  >
                    Điền sẵn
                  </button>
                </div>
              </form>
            )}

            {/* REGISTER STEP 1 */}
            {mode === 'register' && regStep === 1 && (
              <form onSubmit={handleRegisterStep1Submit} className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">Đăng ký tài khoản CTU</h2>
                    <span className="text-xs font-semibold text-[#0054A6] font-mono-tabular">
                      Bước 1/2
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Hệ thống tự động trích xuất MSSV từ email trường cấp và gửi mã OTP xác thực.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên đầy đủ
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="VD: Nguyễn Minh An"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email sinh viên CTU (@student.ctu.edu.vn)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="vd: anb2201234@student.ctu.edu.vn"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                  {regEmailCheck && !regEmailCheck.valid && (
                    <p className="mt-1 text-xs text-red-600 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{regEmailCheck.error}</span>
                    </p>
                  )}
                  {regEmailCheck?.valid && (
                    <div className="mt-1.5 flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 text-xs">
                      <span className="text-[#00A859] font-medium flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Email hợp lệ ({regEmailCheck.role === 'officer' ? 'Cán bộ CTU' : 'Sinh viên CTU'})
                      </span>
                      {regEmailCheck.extractedMssv && (
                        <span className="font-mono-tabular font-bold text-slate-900">
                          MSSV: {regEmailCheck.extractedMssv}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Auto-filled or manual MSSV + Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mã số sinh viên (Tự động)
                    </label>
                    <input
                      type="text"
                      value={regEmailCheck?.extractedMssv || manualMssv}
                      readOnly={Boolean(regEmailCheck?.extractedMssv)}
                      onChange={(e) => setManualMssv(e.target.value)}
                      placeholder="B2201234"
                      className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono-tabular font-semibold rounded-xl border ${
                        regEmailCheck?.extractedMssv
                          ? 'bg-slate-50 border-slate-200 text-[#0054A6]'
                          : 'bg-white border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Số điện thoại / Zalo *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0912345789"
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngành học / Khóa
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={majorCohort}
                      onChange={(e) => setMajorCohort(e.target.value)}
                      placeholder="VD: Kinh tế nông nghiệp - K48"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {MAJOR_SUGGESTIONS.slice(0, 3).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setMajorCohort(item)}
                        className="text-[11px] px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
                    />
                  </div>
                </div>

                {regError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Tiếp tục · Gửi mã xác thực OTP
                </button>
              </form>
            )}

            {/* REGISTER STEP 2: OTP VERIFICATION */}
            {mode === 'register' && regStep === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setRegStep(1);
                    setShowOtpToast(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Quay lại chỉnh sửa thông tin
                </button>

                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">Xác thực OTP Sinh viên</h2>
                    <span className="text-xs font-semibold text-[#00A859] font-mono-tabular">
                      Bước 2/2
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    Nhập mã OTP 6 chữ số đã gửi về{' '}
                    <span className="font-semibold text-slate-900">{regEmail.trim().toLowerCase()}</span>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p>
                    Họ tên: <strong className="text-slate-900">{fullName}</strong>
                  </p>
                  <p>
                    MSSV xác thực:{' '}
                    <strong className="font-mono-tabular text-[#0054A6]">{effectiveMssv}</strong>
                  </p>
                </div>

                <div>
                  <label htmlFor="otp-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mã xác thực 6 số
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="w-full min-h-[48px] pl-10 pr-4 py-2.5 text-center text-xl font-mono-tabular font-bold tracking-[0.4em] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#00A859]/30 focus:border-[#00A859]"
                    />
                  </div>
                </div>

                {otpError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{otpError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Xác thực & Kích hoạt Tích xanh CTU
                </button>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span>Chưa nhận được mã OTP?</span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-[#0054A6] font-semibold hover:underline cursor-pointer"
                  >
                    Gửi lại mã mới
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-slate-500 mt-5">
            Số điện thoại cá nhân được che mặc định và chỉ mở khóa khi hai sinh viên xác nhận ghép chuyến.
          </p>
        </div>
      </div>
    </div>
  );
};
