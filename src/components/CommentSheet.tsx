import { useRef, useState } from 'react';
import {
  X,
  Send,
  Image as ImageIcon,
  Video,
  Smile,
  Sparkles,
} from 'lucide-react';
import type { CommentItem, PostItem } from '../types';
import {
  GIF_LIBRARY,
  QUICK_EMOJIS,
  compressImageToDataUrl,
  formatRelativeArabicTime,
} from '../lib/utils';
import { Avatar } from './Avatar';
import { VoiceNotePlayer, VoiceRecorderButton } from './VoiceRecorder';

interface CommentSheetProps {
  post: PostItem | null;
  comments: CommentItem[];
  onClose: () => void;
  onAddComment: (payload: {
    postId: string;
    type: CommentItem['type'];
    text?: string;
    mediaUrl?: string;
    gifId?: string;
    voiceDuration?: number;
  }) => void;
}

export function CommentSheet({
  post,
  comments,
  onClose,
  onAddComment,
}: CommentSheetProps) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showGifs, setShowGifs] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  if (!post) return null;

  const submitText = () => {
    const clean = text.trim();
    if (!clean) return;
    onAddComment({
      postId: post.id,
      type: 'text',
      text: clean,
    });
    setText('');
    setShowEmojis(false);
  };

  const handleGifPick = (gifId: string, label: string) => {
    onAddComment({
      postId: post.id,
      type: 'gif',
      gifId,
      text: label,
    });
    setShowGifs(false);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setErrorMsg('');
      const compressed = await compressImageToDataUrl(file, 640, 0.72);
      onAddComment({
        postId: post.id,
        type: 'image',
        mediaUrl: compressed,
        text: text.trim() || undefined,
      });
      setText('');
    } catch {
      setErrorMsg('تعذر تحميل الصورة، حاول باختيار صورة أخرى.');
    }
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('يرجى اختيار فيديو بحجم أقل من 12 ميغابايت.');
      return;
    }
    setErrorMsg('');
    const objectUrl = URL.createObjectURL(file);
    onAddComment({
      postId: post.id,
      type: 'video',
      mediaUrl: objectUrl,
      text: text.trim() || 'مقطع فيديو مرفق',
    });
    setText('');
  };

  const handleVoice = (duration: number, audioUrl?: string) => {
    onAddComment({
      postId: post.id,
      type: 'voice',
      voiceDuration: duration,
      mediaUrl: audioUrl,
      text: 'ملاحظة صوتية',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[88vh] sm:max-h-[82vh] animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="التعليقات"
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="w-10 h-1 rounded-full bg-[#D7DCD8]" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E3E7E4]">
          <div className="min-w-0">
            <h2 className="font-heading text-base font-bold text-[#131B16] truncate">
              التعليقات ({comments.length})
            </h2>
            <p className="text-xs text-[#5A655F] truncate mt-0.5">{post.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] transition-colors shrink-0"
            aria-label="إغلاق التعليقات"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {comments.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-heading text-sm font-bold text-[#131B16]">
                لا توجد تعليقات بعد
              </p>
              <p className="text-xs text-[#5A655F] mt-1">
                كن أول من يضيف تعليقاً أو صورة أو ملاحظة صوتية.
              </p>
            </div>
          ) : (
            comments.map((comment) => {
              const gifMeta = comment.gifId
                ? GIF_LIBRARY.find((g) => g.id === comment.gifId)
                : undefined;

              return (
                <div key={comment.id} className="flex items-start gap-3">
                  <Avatar name={comment.authorName} src={comment.authorAvatar} size="sm" />
                  <div className="flex-1 min-w-0 bg-[#F6F7F5] rounded-2xl px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-xs font-bold text-[#131B16] truncate">
                        {comment.authorName}
                      </span>
                      <span className="text-[11px] text-[#5A655F] shrink-0">
                        {formatRelativeArabicTime(comment.createdAtMs)}
                      </span>
                    </div>

                    {comment.type === 'gif' && gifMeta && (
                      <div
                        className={`mt-2 rounded-2xl p-4 flex items-center gap-3 ${gifMeta.bgClass} ${gifMeta.textClass}`}
                      >
                        <span className="text-3xl animate-gif-pulse select-none">
                          {gifMeta.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="font-heading text-sm font-bold truncate">
                            {gifMeta.label}
                          </div>
                          <div className="text-xs opacity-80">{gifMeta.sublabel}</div>
                        </div>
                      </div>
                    )}

                    {comment.type === 'image' && comment.mediaUrl && (
                      <img
                        src={comment.mediaUrl}
                        alt="صورة مرفقة في التعليق"
                        referrerPolicy="no-referrer"
                        className="mt-2 rounded-2xl max-h-56 w-full object-cover border border-[#E3E7E4]"
                      />
                    )}

                    {comment.type === 'video' && comment.mediaUrl && (
                      <video
                        src={comment.mediaUrl}
                        controls
                        className="mt-2 rounded-2xl max-h-56 w-full bg-black"
                      />
                    )}

                    {comment.type === 'voice' && (
                      <div className="mt-2">
                        <VoiceNotePlayer
                          duration={comment.voiceDuration || 4}
                          audioUrl={comment.mediaUrl}
                        />
                      </div>
                    )}

                    {comment.text && comment.type !== 'voice' && (
                      <p className="text-sm text-[#131B16] leading-relaxed mt-1.5 break-words">
                        {comment.text}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Picker drawers */}
        {showEmojis && (
          <div className="px-4 py-2.5 border-t border-[#E3E7E4] bg-[#F6F7F5] flex items-center gap-1 overflow-x-auto no-scrollbar">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setText((prev) => `${prev}${emoji}`)}
                className="w-10 h-10 rounded-xl hover:bg-white text-xl flex items-center justify-center shrink-0 transition-colors"
                aria-label={`إضافة ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {showGifs && (
          <div className="px-4 py-3 border-t border-[#E3E7E4] bg-[#F6F7F5] grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
            {GIF_LIBRARY.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => handleGifPick(gif.id, gif.label)}
                className={`rounded-2xl p-2.5 text-right flex flex-col gap-1 transition-transform active:scale-[0.97] ${gif.bgClass} ${gif.textClass}`}
              >
                <span className="text-xl leading-none">{gif.emoji}</span>
                <span className="font-heading text-xs font-bold leading-snug">
                  {gif.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="px-5 py-2 text-xs text-[#CF1435] bg-[#FCEBEF]">{errorMsg}</div>
        )}

        {/* Composer */}
        <div className="px-3 py-3 border-t border-[#E3E7E4] bg-white pb-safe">
          <div className="flex items-center gap-1 mb-2 px-1">
            <button
              type="button"
              onClick={() => {
                setShowEmojis((v) => !v);
                setShowGifs(false);
              }}
              className={`h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold transition-colors ${
                showEmojis ? 'bg-[#E8F3EC] text-[#006B38]' : 'text-[#5A655F] hover:bg-[#F6F7F5]'
              }`}
              aria-label="الرموز التعبيرية"
            >
              <Smile className="w-4 h-4" />
              <span>إيموجي</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowGifs((v) => !v);
                setShowEmojis(false);
              }}
              className={`h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold transition-colors ${
                showGifs ? 'bg-[#E8F3EC] text-[#006B38]' : 'text-[#5A655F] hover:bg-[#F6F7F5]'
              }`}
              aria-label="بطاقات GIF"
            >
              <Sparkles className="w-4 h-4" />
              <span>GIF</span>
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold text-[#5A655F] hover:bg-[#F6F7F5] transition-colors"
              aria-label="إرفاق صورة"
            >
              <ImageIcon className="w-4 h-4" />
              <span>صورة</span>
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold text-[#5A655F] hover:bg-[#F6F7F5] transition-colors"
              aria-label="إرفاق فيديو"
            >
              <Video className="w-4 h-4" />
              <span>فيديو</span>
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFile}
              className="hidden"
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoFile}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitText();
                }
              }}
              placeholder="اكتب تعليقك المضحك..."
              className="flex-1 h-11 px-4 rounded-full bg-[#F6F7F5] text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white transition-colors"
            />
            <VoiceRecorderButton onRecorded={handleVoice} compact />
            <button
              type="button"
              onClick={submitText}
              disabled={!text.trim()}
              className="w-11 h-11 rounded-full bg-[#006B38] text-white flex items-center justify-center shrink-0 hover:bg-[#004F29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="إرسال التعليق"
            >
              <Send className="w-4 h-4 rotate-180" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
