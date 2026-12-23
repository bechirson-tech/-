import { useState } from 'react';
import {
  MessageCircle,
  Bookmark,
  Share2,
  ThumbsDown,
  Flag,
  UserPlus,
  UserCheck,
  SmilePlus,
  MoreHorizontal,
  X,
  Check,
  Copy,
  Send,
  Laugh,
} from 'lucide-react';
import type {
  ContactItem,
  PostCategory,
  PostItem,
  ReactionKey,
} from '../types';
import {
  CATEGORY_LABELS,
  DISLIKE_REASONS,
  REACTION_META,
  REPORT_REASONS,
  formatCompactNumber,
  formatRelativeArabicTime,
} from '../lib/utils';
import { Avatar } from './Avatar';

interface FeedViewProps {
  posts: PostItem[];
  showInteractionBar: boolean;
  onToggleInteractionBar: () => void;
  activeReactions: Record<string, ReactionKey>;
  savedPostIds: Set<string>;
  followedIds: Set<string>;
  dislikedPostIds: Record<string, string>;
  contacts: ContactItem[];
  onReact: (postId: string, emoji: ReactionKey) => void;
  onDislike: (postId: string, reason: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenComments: (post: PostItem) => void;
  onReportPost: (postId: string, reason: string, details: string) => void;
  onShareToContact: (contactId: string, post: PostItem) => void;
  onNotify: (message: string) => void;
}

const FILTER_OPTIONS: Array<{ key: 'all' | PostCategory; label: string }> = [
  { key: 'all', label: 'الكل' },
  { key: 'comedy', label: 'كوميديا' },
  { key: 'sports', label: 'رياضة' },
  { key: 'drama', label: 'دراما' },
  { key: 'useful', label: 'مفيد' },
];

export function FeedView({
  posts,
  showInteractionBar,
  onToggleInteractionBar,
  activeReactions,
  savedPostIds,
  followedIds,
  dislikedPostIds,
  contacts,
  onReact,
  onDislike,
  onToggleSave,
  onToggleFollow,
  onOpenComments,
  onReportPost,
  onShareToContact,
  onNotify,
}: FeedViewProps) {
  const [filter, setFilter] = useState<'all' | PostCategory>('all');
  const [openReactionPostId, setOpenReactionPostId] = useState<string | null>(null);
  const [dislikeTarget, setDislikeTarget] = useState<PostItem | null>(null);
  const [dislikeReason, setDislikeReason] = useState('');
  const [reportTarget, setReportTarget] = useState<PostItem | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [shareTarget, setShareTarget] = useState<PostItem | null>(null);
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [brokenMediaIds, setBrokenMediaIds] = useState<Set<string>>(new Set());

  const filteredPosts =
    filter === 'all' ? posts : posts.filter((p) => p.category === filter);

  const handleCopyLink = async (post: PostItem) => {
    const shareText = `${post.title} — ضحكني DZ`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      onNotify('تم نسخ رابط الموقف لمشاركته.');
    } catch {
      onNotify('جاهز للمشاركة مع أصدقائك.');
    }
    setShareTarget(null);
  };

  return (
    <div className="w-full max-w-[580px] mx-auto px-3 sm:px-4 pt-3 pb-28 lg:pb-12">
      {/* Category filter row + interaction bar preference */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div
          className="flex items-center gap-1 p-1 bg-[#ECEFE9] rounded-2xl overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="تصفية التصنيفات"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.key)}
                className={`px-3.5 h-9 rounded-xl text-xs font-heading font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-[#006B38] shadow-sm'
                    : 'text-[#5A655F] hover:text-[#131B16]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleInteractionBar}
          className="h-9 px-3 rounded-xl text-xs font-heading font-bold text-[#5A655F] hover:bg-[#ECEFE9] whitespace-nowrap shrink-0 transition-colors"
          title="إظهار أو إخفاء شريط التفاعل الاختياري"
        >
          {showInteractionBar ? 'إخفاء الأزرار' : 'إظهار الأزرار'}
        </button>
      </div>

      {/* Vertical Reels-style stream with generous side/vertical margins */}
      <div className="space-y-6">
        {filteredPosts.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E3E7E4]">
            <p className="font-heading text-base font-bold text-[#131B16]">
              لا توجد منشورات في هذا التصنيف حالياً
            </p>
            <p className="text-sm text-[#5A655F] mt-1">
              اختر تصنيفاً آخر أو شارك موقفك المضحك الآن.
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const activeReaction = activeReactions[post.id];
            const reactionMeta = activeReaction ? REACTION_META[activeReaction] : null;
            const isSaved = savedPostIds.has(post.id);
            const isFollowed = followedIds.has(post.authorId);
            const isDisliked = Boolean(dislikedPostIds[post.id]);
            const mediaBroken = brokenMediaIds.has(post.id);

            return (
              <article
                key={post.id}
                className="bg-white rounded-3xl overflow-hidden border border-[#E3E7E4] shadow-[0_6px_24px_rgba(19,27,22,0.04)]"
              >
                {/* Author Header */}
                <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={post.authorName} src={post.authorAvatar} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-sm font-bold text-[#131B16] truncate">
                          {post.authorName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onToggleFollow(post.authorId)}
                          className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            isFollowed
                              ? 'text-[#5A655F]'
                              : 'text-[#006B38] hover:text-[#004F29]'
                          }`}
                        >
                          {isFollowed ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>متابَع</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>متابعة</span>
                            </>
                          )}
                        </button>
                      </div>
                      {/* Zero-pill unboxed metadata with dot separators */}
                      <p className="text-xs text-[#5A655F] truncate mt-0.5">
                        <span>{CATEGORY_LABELS[post.category]}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{post.wilaya}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{formatRelativeArabicTime(post.createdAtMs)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setMenuPostId((cur) => (cur === post.id ? null : post.id))}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] transition-colors"
                      aria-label="خيارات المنشور"
                    >
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                    {menuPostId === post.id && (
                      <div className="absolute left-0 top-11 z-20 w-44 bg-white rounded-2xl border border-[#E3E7E4] shadow-lg py-1.5 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setMenuPostId(null);
                            setReportTarget(post);
                          }}
                          className="w-full px-4 py-2.5 text-right text-xs font-bold text-[#CF1435] hover:bg-[#FCEBEF] flex items-center gap-2 transition-colors"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>الإبلاغ عن محتوى</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuPostId(null);
                            onToggleSave(post.id);
                          }}
                          className="w-full px-4 py-2.5 text-right text-xs font-bold text-[#131B16] hover:bg-[#F6F7F5] flex items-center gap-2 transition-colors"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{isSaved ? 'إزالة من المحفوظات' : 'حفظ المنشور'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Story Headline & Copy */}
                <div className="px-4 pb-3">
                  <h2 className="font-heading text-lg font-bold text-[#131B16] leading-snug">
                    {post.title}
                  </h2>
                  <p className="text-[15px] text-[#2B352F] leading-relaxed mt-1.5">
                    {post.body}
                  </p>
                </div>

                {/* Media Canvas (Reels-style 3:4 padded inside card) */}
                {post.mediaType !== 'none' && post.mediaUrl && (
                  <div className="px-3 pb-3">
                    {post.mediaType === 'video' ? (
                      <div className="rounded-2xl overflow-hidden bg-black aspect-[4/5] max-h-[540px] flex items-center justify-center">
                        <video
                          src={post.mediaUrl}
                          controls
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : mediaBroken ? (
                      <div className="rounded-2xl aspect-[4/5] max-h-[460px] bg-gradient-to-br from-[#E8F3EC] via-[#F6F7F5] to-[#FCEBEF] flex flex-col items-center justify-center p-6 text-center">
                        <Laugh className="w-12 h-12 text-[#006B38] mb-3" />
                        <p className="font-heading text-base font-bold text-[#131B16]">
                          {post.title}
                        </p>
                      </div>
                    ) : (
                      <div className="relative rounded-2xl overflow-hidden bg-[#EEF0ED] aspect-[3/4] max-h-[560px]">
                        <img
                          src={post.mediaUrl}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenMediaIds((prev) => new Set(prev).add(post.id))
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Stats Summary Line */}
                <div className="px-4 pb-2.5 flex items-center justify-between text-xs text-[#5A655F]">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-medium">
                      {formatCompactNumber(post.reactionsCount)} تفاعل
                    </span>
                    {post.dislikesCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatCompactNumber(post.dislikesCount)} غير معجب
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenComments(post)}
                    className="hover:text-[#006B38] transition-colors tabular-nums"
                  >
                    {post.commentsCount} تعليق
                  </button>
                </div>

                {/* Optional Interaction Bar */}
                {showInteractionBar && (
                  <div className="relative border-t border-[#E3E7E4] px-2 py-1.5">
                    {openReactionPostId === post.id && (
                      <div
                        className="absolute bottom-full right-3 mb-2 z-20 flex items-center gap-1 bg-white rounded-full px-2 py-1.5 border border-[#E3E7E4] shadow-xl animate-sheet-up"
                        role="menu"
                        aria-label="اختر التفاعل"
                      >
                        {(Object.keys(REACTION_META) as ReactionKey[]).map((key) => {
                          const meta = REACTION_META[key];
                          const isSelected = activeReaction === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                onReact(post.id, key);
                                setOpenReactionPostId(null);
                              }}
                              className={`w-11 h-11 rounded-full flex items-center justify-center text-2xl transition-transform hover:scale-125 ${
                                isSelected ? 'bg-[#E8F3EC]' : ''
                              }`}
                              title={meta.label}
                              aria-label={meta.label}
                            >
                              {meta.emoji}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-0.5">
                        {/* Facebook-style emoji reaction button */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenReactionPostId((cur) => (cur === post.id ? null : post.id))
                          }
                          className={`min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-heading font-bold transition-colors ${
                            reactionMeta
                              ? `${reactionMeta.colorClass} bg-[#F6F7F5]`
                              : 'text-[#5A655F] hover:bg-[#F6F7F5] hover:text-[#131B16]'
                          }`}
                        >
                          {reactionMeta ? (
                            <span className="text-lg leading-none animate-reaction-bounce">
                              {reactionMeta.emoji}
                            </span>
                          ) : (
                            <SmilePlus className="w-[18px] h-[18px]" />
                          )}
                          <span>{reactionMeta ? reactionMeta.label : 'تفاعل'}</span>
                        </button>

                        {/* Dislike with optional reason */}
                        <button
                          type="button"
                          onClick={() => {
                            setDislikeReason(dislikedPostIds[post.id] || '');
                            setDislikeTarget(post);
                          }}
                          className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1 text-xs font-bold transition-colors ${
                            isDisliked
                              ? 'text-[#CF1435] bg-[#FCEBEF]'
                              : 'text-[#5A655F] hover:bg-[#F6F7F5]'
                          }`}
                          aria-label="لم يعجبني"
                          title="لم يعجبني"
                        >
                          <ThumbsDown className="w-[17px] h-[17px]" />
                        </button>

                        {/* Comments */}
                        <button
                          type="button"
                          onClick={() => onOpenComments(post)}
                          className="min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-heading font-bold text-[#5A655F] hover:bg-[#F6F7F5] hover:text-[#131B16] transition-colors"
                        >
                          <MessageCircle className="w-[18px] h-[18px]" />
                          <span>تعليق</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleSave(post.id)}
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
                            isSaved
                              ? 'text-[#006B38] bg-[#E8F3EC]'
                              : 'text-[#5A655F] hover:bg-[#F6F7F5]'
                          }`}
                          aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ'}
                          title="حفظ"
                        >
                          <Bookmark className={`w-[18px] h-[18px] ${isSaved ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setShareTarget(post)}
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] transition-colors"
                          aria-label="مشاركة"
                          title="مشاركة"
                        >
                          <Share2 className="w-[18px] h-[18px]" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Dislike Reason Modal */}
      {dislikeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          onClick={() => setDislikeTarget(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-base font-bold text-[#131B16]">
                لم يعجبني — سبب اختياري
              </h3>
              <button
                type="button"
                onClick={() => setDislikeTarget(null)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F6F7F5]"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {DISLIKE_REASONS.map((reason) => {
                const selected = dislikeReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setDislikeReason(selected ? '' : reason)}
                    className={`w-full px-4 h-11 rounded-2xl text-right text-sm font-medium border flex items-center justify-between transition-colors ${
                      selected
                        ? 'border-[#CF1435] bg-[#FCEBEF] text-[#CF1435]'
                        : 'border-[#E3E7E4] text-[#131B16] hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <span>{reason}</span>
                    {selected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  onDislike(dislikeTarget.id, dislikeReason);
                  setDislikeTarget(null);
                }}
                className="flex-1 h-12 rounded-2xl bg-[#CF1435] text-white font-heading text-sm font-bold hover:bg-[#b0102c] transition-colors"
              >
                تأكيد عدم الإعجاب
              </button>
              <button
                type="button"
                onClick={() => setDislikeTarget(null)}
                className="px-5 h-12 rounded-2xl bg-[#F6F7F5] text-[#131B16] font-heading text-sm font-bold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Content Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          onClick={() => setReportTarget(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-base font-bold text-[#131B16]">
                الإبلاغ عن محتوى مسيء
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F6F7F5]"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {REPORT_REASONS.map((reason) => {
                const selected = reportReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setReportReason(reason)}
                    className={`w-full px-4 h-11 rounded-2xl text-right text-sm font-medium border flex items-center justify-between transition-colors ${
                      selected
                        ? 'border-[#006B38] bg-[#E8F3EC] text-[#006B38]'
                        : 'border-[#E3E7E4] text-[#131B16] hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <span>{reason}</span>
                    {selected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              rows={3}
              placeholder="تفاصيل إضافية (اختياري)..."
              className="mt-3 w-full rounded-2xl bg-[#F6F7F5] px-4 py-3 text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white resize-none"
            />
            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  onReportPost(reportTarget.id, reportReason, reportDetails.trim());
                  setReportDetails('');
                  setReportTarget(null);
                }}
                className="flex-1 h-12 rounded-2xl bg-[#CF1435] text-white font-heading text-sm font-bold hover:bg-[#b0102c] transition-colors"
              >
                إرسال البلاغ
              </button>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-5 h-12 rounded-2xl bg-[#F6F7F5] text-[#131B16] font-heading text-sm font-bold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Sheet */}
      {shareTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          onClick={() => setShareTarget(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-base font-bold text-[#131B16]">
                مشاركة الموقف
              </h3>
              <button
                type="button"
                onClick={() => setShareTarget(null)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F6F7F5]"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleCopyLink(shareTarget)}
              className="w-full h-12 px-4 rounded-2xl bg-[#E8F3EC] text-[#006B38] font-heading text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#d8ebdf] transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>نسخ رابط المنشور</span>
            </button>

            <p className="font-heading text-xs font-bold text-[#5A655F] mt-5 mb-2.5">
              إرسال سريع إلى محادثة
            </p>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => {
                    onShareToContact(contact.id, shareTarget);
                    setShareTarget(null);
                  }}
                  className="w-full px-3 py-2.5 rounded-2xl flex items-center justify-between hover:bg-[#F6F7F5] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={contact.displayName} src={contact.avatarUrl} size="sm" />
                    <span className="text-sm font-bold text-[#131B16] truncate">
                      {contact.displayName}
                    </span>
                  </div>
                  <Send className="w-4 h-4 text-[#006B38] rotate-180 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
