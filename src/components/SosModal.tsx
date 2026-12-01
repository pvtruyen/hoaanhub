import React, { useState } from 'react';
import { AlertTriangle, MapPin, Phone, X } from 'lucide-react';
import { SosIssueType, StudentUser } from '../types';

interface SosModalProps {
  isOpen: boolean;
  currentUser: StudentUser;
  onClose: () => void;
  onSubmitSos: (payload: {
    issueType: SosIssueType;
    locationText: string;
    phone: string;
    note: string;
  }) => void;
}

const ISSUE_TYPES: SosIssueType[] = [
  'Thủng lốp / Xì bánh',
  'Hết xăng giữa đường',
  'Chết máy / Hư xe',
  'Hỗ trợ khẩn cấp khác',
];

const LOCATION_PRESETS = [
  'Gần cầu Cái Tắc (QL1A / QL61)',
  'Đoạn QL61 cách CSHG Hòa An 5km',
  'Khu vực cầu Cái Răng',
  'Ngã tư Rạch Gòi hướng về Hòa An',
];

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onSubmitSos,
}) => {
  const [issueType, setIssueType] = useState<SosIssueType>('Thủng lốp / Xì bánh');
  const [locationText, setLocationText] = useState('');
  const [phone, setPhone] = useState(currentUser.phone);
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationText.trim() || !phone.trim()) return;
    onSubmitSos({
      issueType,
      locationText: locationText.trim(),
      phone: phone.replace(/\D/g, '') || currentUser.phone,
      note: note.trim(),
    });
    setLocationText('');
    setNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Phát tín hiệu SOS Xe Cộ"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-red-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5" />
            <div>
              <h3 className="text-base font-bold leading-tight">Phát tín hiệu SOS Xe Cộ</h3>
              <p className="text-xs text-red-100">
                Gửi vị trí sự cố tới sinh viên CTU & Đội phản ứng nhanh tuyến 40km
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-red-700/60 flex items-center justify-center text-white cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Loại sự cố đang gặp phải
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ISSUE_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setIssueType(type)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                    issueType === type
                      ? 'border-red-600 bg-red-50 text-red-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vị trí hiện tại (càng cụ thể càng tốt) *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="VD: Gần cầu Cái Tắc, cách CSHG 5km..."
                required
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {LOCATION_PRESETS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocationText(loc)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Số điện thoại liên hệ khẩn *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mô tả thêm (màu xe, biển số, tình trạng)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Xe Vision màu xanh, đang đậu sát lề bên phải hướng về Hòa An..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              Gửi tín hiệu SOS ngay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
