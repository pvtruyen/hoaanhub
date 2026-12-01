import React, { useRef, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Flag,
  Image as ImageIcon,
  Link2,
  MapPin,
  Send,
  Smile,
  Upload,
  X,
} from 'lucide-react';
import { LOCKET_PRESET_IMAGES } from '../data/mockData';
import { LocketMoment, LocketReactionType, StudentUser } from '../types';
import { formatRelativeVi } from '../utils/ctuHelpers';
import { compressImageFile, formatBytesVi } from '../utils/storageManager';
import { ReportModal } from './ReportModal';

interface LocketTabProps {
  currentUser: StudentUser;
  moments: LocketMoment[];
  onCreateMoment: (
    moment: Omit<LocketMoment, 'id' | 'createdAt' | 'reactions' | 'replies' | 'userReacted'>
  ) => void;
  onReactMoment: (momentId: string, emoji: LocketReactionType) => void;
  onReplyMoment: (momentId: string, text: string) => void;
  onReportMoment: (momentId: string, reason: string) => void;
}

const REACTION_LIST: LocketReactionType[] = ['❤️', '😂', '🔥', '🛵'];

const MOOD_OPTIONS = ['Thư giãn', 'Năng lượng', 'Tỉnh táo', 'Tình nguyện', 'Ôn thi'];

export const LocketTab: React.FC<LocketTabProps> = ({
  currentUser,
  moments,
  onCreateMoment,
  onReactMoment,
  onReplyMoment,
  onReportMoment,
}) => {
  const [showComposer, setShowComposer] = useState(false);
  const [imageUrl, setImageUrl] = useState(LOCKET_PRESET_IMAGES[0].url);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [caption, setCaption] = useState('');
  const [locationTag, setLocationTag] = useState('Giảng đường CSHG Hòa An');
  const [moodLabel, setMoodLabel] = useState('Thư giãn');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reportTarget, setReportTarget] = useState<LocketMoment | null>(null);
  const [floatingBurst, setFloatingBurst] = useState<{
    id: string;
    momentId: string;
    emoji: LocketReactionType;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await compressImageFile(file, 960, 0.78);
      setImageUrl(result.dataUrl);
      setCustomUrlInput('');
      setCompressionNote(
        `Đã nén tối ưu lưu trữ: ${formatBytesVi(result.originalBytes)} → ${formatBytesVi(
          result.compressedBytes
        )} (-${result.savedPercent}%)`
      );
    } catch {
      setCompressionNote('Không thể xử lý tệp ảnh đã chọn.');
    }
  };

  const handleApplyCustomUrl = () => {
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    setImageUrl(trimmed);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;

    onCreateMoment({
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      authorMssv: currentUser.mssv,
      authorMajor: currentUser.majorCohort,
      authorVerified: currentUser.isVerified,
      imageUrl: imageUrl || LOCKET_PRESET_IMAGES[0].url,
      caption: caption.trim().slice(0, 60),
      locationTag: locationTag.trim() || 'Cơ sở Hậu Giang',
      moodLabel,
    });

    setCaption('');
    setCustomUrlInput('');
    setCompressionNote(null);
    setShowComposer(false);
  };

  const triggerReaction = (momentId: string, emoji: LocketReactionType) => {
    onReactMoment(momentId, emoji);
    setFloatingBurst({
      id: `${momentId}-${Date.now()}`,
      momentId,
      emoji,
    });
    setTimeout(() => {
      setFloatingBurst((prev) => (prev?.momentId === momentId ? null : prev));
    }, 650);
  };

  const handleSendReply = (e: React.FormEvent, momentId: string) => {
    e.preventDefault();
    const text = (replyDrafts[momentId] || '').trim();
    if (!text) return;
    onReplyMoment(momentId, text);
    setReplyDrafts((prev) => ({ ...prev, [momentId]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Header Action Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Khoảnh khắc CSHG (Locket)</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Chia sẻ tức thì đời sống sinh viên tại Hòa An, căn-tin và cung đường 40km cùng bạn học CTU.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          {showComposer ? 'Đóng khung đăng' : 'Đăng khoảnh khắc mới'}
        </button>
      </div>

      {/* Quick Composer Panel */}
      {showComposer && (
        <form
          onSubmit={handlePublish}
          className="bg-white rounded-2xl border border-[#0054A6]/30 p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Preview Frame */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0054A6] to-[#00A859]">
              <img
                src={imageUrl}
                alt="Xem trước ảnh Locket"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <p className="text-[11px] text-white/80">
                  {locationTag || 'Cơ sở Hậu Giang'} · {moodLabel}
                </p>
                <p className="text-sm font-semibold mt-0.5 break-words">
                  {caption || 'Nhập dòng trạng thái ngắn (tối đa 60 ký tự)...'}
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tạo thẻ Locket CSHG</h3>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Image Source Picker */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Chọn ảnh từ máy, link ảnh hoặc ảnh gợi ý CSHG
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#0054A6]" />
                  Tải ảnh lên
                </button>

                <div className="flex-1 min-w-[200px] flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      placeholder="Hoặc dán link ảnh..."
                      className="w-full min-h-[40px] pl-8 pr-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCustomUrl}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Dùng link
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {LOCKET_PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setImageUrl(preset.url);
                      setCompressionNote(null);
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      imageUrl === preset.url
                        ? 'border-[#0054A6] bg-[#0054A6]/10 text-[#0054A6] font-semibold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {compressionNote && (
                <p className="text-[11px] font-medium text-[#00A859] font-mono-tabular">
                  {compressionNote}
                </p>
              )}
            </div>

            {/* Caption <= 60 chars */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Dòng trạng thái ngắn
                </label>
                <span
                  className={`text-xs font-mono-tabular ${
                    caption.length >= 55 ? 'text-amber-600 font-bold' : 'text-slate-500'
                  }`}
                >
                  {caption.length}/60
                </span>
              </div>
              <input
                type="text"
                maxLength={60}
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, 60))}
                placeholder="VD: Chiều Hòa An gió mát quá các bạn ơi..."
                required
                className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/25 focus:border-[#0054A6]"
              />
            </div>

            {/* Location & Mood */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vị trí
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={locationTag}
                    onChange={(e) => setLocationTag(e.target.value)}
                    className="w-full min-h-[42px] pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tâm trạng
                </label>
                <div className="relative">
                  <Smile className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={moodLabel}
                    onChange={(e) => setMoodLabel(e.target.value)}
                    className="w-full min-h-[42px] pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    {MOOD_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#00A859] hover:bg-[#008f4b] text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Đăng lên Locket CSHG
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Locket Photo Cards Feed */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {moments
          .filter(
            (m) =>
              m.moderation?.status !== 'hidden' ||
              m.authorId === currentUser.id ||
              currentUser.role === 'officer'
          )
          .map((moment) => {
          const isImgBroken = brokenImages[moment.id];
          const isAuthor = moment.authorId === currentUser.id;

          return (
            <article
              key={moment.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs flex flex-col justify-between"
            >
              <div>
                {/* Author Header */}
                <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-900">{moment.authorName}</h3>
                      {moment.authorVerified && (
                        <BadgeCheck className="w-4 h-4 text-[#0054A6]" aria-label="Đã xác thực CTU" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono-tabular">{moment.authorMssv}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{moment.locationTag}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatRelativeVi(moment.createdAt)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[#00A859] whitespace-nowrap">
                      {moment.moodLabel}
                    </span>
                    {!isAuthor && (
                      <button
                        type="button"
                        onClick={() => setReportTarget(moment)}
                        title="Báo cáo hậu kiểm"
                        aria-label="Báo cáo hậu kiểm"
                        className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Large Rounded Photo Frame */}
                <div className="px-3">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0054A6] via-[#0277BD] to-[#00A859]">
                    {!isImgBroken ? (
                      <img
                        src={moment.imageUrl}
                        alt={moment.caption}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [moment.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center">
                        <ImageIcon className="w-10 h-10 opacity-80 mb-2" />
                        <p className="text-sm font-semibold">{moment.locationTag}</p>
                      </div>
                    )}

                    {/* Contrast Scrim & Short Caption Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

                    {/* Floating Emoji Animation */}
                    {floatingBurst && floatingBurst.momentId === moment.id && (
                      <div
                        key={floatingBurst.id}
                        className="absolute bottom-14 right-6 text-3xl pointer-events-none animate-float-up"
                        aria-hidden="true"
                      >
                        {floatingBurst.emoji}
                      </div>
                    )}

                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <p className="text-sm sm:text-base font-semibold leading-snug drop-shadow-xs">
                        {moment.caption}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Reaction Bar */}
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {REACTION_LIST.map((emoji) => {
                      const count = moment.reactions[emoji] || 0;
                      const reacted = moment.userReacted?.includes(emoji);

                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => triggerReaction(moment.id, emoji)}
                          className={`min-h-[38px] px-2.5 py-1 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-transform active:scale-95 cursor-pointer ${
                            reacted
                              ? 'border-[#0054A6]/40 bg-[#0054A6]/10 text-[#0054A6]'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span>{emoji}</span>
                          <span className="font-mono-tabular">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {moment.replies.length} phản hồi
                  </span>
                </div>
              </div>

              {/* Replies & Quick Message Box */}
              <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2.5">
                {moment.replies.length > 0 && (
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {moment.replies.map((reply) => (
                      <div key={reply.id} className="text-xs leading-relaxed">
                        <span className="font-bold text-slate-900">{reply.authorName}</span>
                        <span className="text-slate-400 font-mono-tabular ml-1">
                          ({reply.authorMssv})
                        </span>
                        <span className="text-slate-700 ml-1.5">{reply.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => handleSendReply(e, moment.id)}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyDrafts[moment.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [moment.id]: e.target.value }))
                    }
                    placeholder="Gửi tin nhắn nhanh tới khoảnh khắc này..."
                    className="flex-1 min-h-[40px] px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20 focus:border-[#0054A6]"
                  />
                  <button
                    type="submit"
                    aria-label="Gửi phản hồi"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0054A6] hover:bg-[#004488] text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </div>

      <ReportModal
        isOpen={Boolean(reportTarget)}
        targetTitle={
          reportTarget ? `${reportTarget.authorName}: "${reportTarget.caption}"` : ''
        }
        onClose={() => setReportTarget(null)}
        onSubmitReport={(reason) => {
          if (reportTarget) {
            onReportMoment(reportTarget.id, reason);
          }
        }}
      />
    </div>
  );
};
