import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  targetTitle: string;
  onClose: () => void;
  onSubmitReport: (reason: string) => void;
}

const REPORT_REASONS = [
  'Mức chia xăng cao bất thường / chạy dịch vụ trá hình',
  'Thông tin giờ đi / điểm đón không chính xác hoặc spam',
  'Hình ảnh / ngôn từ chưa phù hợp chuẩn mực sinh viên CTU',
  'Liên kết đáng ngờ / quảng cáo thương mại',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  targetTitle,
  onClose,
  onSubmitReport,
}) => {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [customNote, setCustomNote] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = customNote.trim()
      ? `${selectedReason} (${customNote.trim()})`
      : selectedReason;
    onSubmitReport(finalReason);
    setCustomNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Báo cáo hậu kiểm duyệt"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">Gửi báo cáo hậu kiểm</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600">
            Nội dung được báo cáo: <strong className="text-slate-900">{targetTitle}</strong>
          </p>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Chọn lý do cần hậu kiểm duyệt
            </label>
            {REPORT_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setSelectedReason(reason)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                  selectedReason === reason
                    ? 'border-amber-500 bg-amber-50 text-amber-900 font-semibold'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {reason}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chi tiết bổ sung (không bắt buộc)
            </label>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Mô tả ngắn để Ban quản trị CSHG xử lý nhanh..."
              className="w-full min-h-[42px] px-3.5 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              Gửi vào hàng đợi hậu kiểm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
