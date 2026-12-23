import { useMemo, useState } from 'react';
import { Award, MessageCircle, Heart, Laugh } from 'lucide-react';
import type { LeaderboardPeriod, PostItem } from '../types';
import { CATEGORY_LABELS, formatCompactNumber } from '../lib/utils';
import { Avatar } from './Avatar';

interface LeaderboardViewProps {
  posts: PostItem[];
  onOpenPost: (post: PostItem) => void;
}

const PERIOD_TABS: Array<{ key: LeaderboardPeriod; label: string }> = [
  { key: 'weekly', label: 'أسبوعي' },
  { key: 'monthly', label: 'شهري' },
  { key: 'yearly', label: 'سنوي' },
];

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 shrink-0">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-sky-500 stroke-sky-700" strokeWidth="1.5">
          <path d="M12 2L4 9L12 22L20 9L12 2Z" />
          <path d="M4 9H20" stroke="#E0F2FE" strokeWidth="1.2" />
        </svg>
        <span className="font-heading text-xs font-bold">ألماسي</span>
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 shrink-0">
        <Award className="w-4 h-4 text-amber-500" />
        <span className="font-heading text-xs font-bold">ذهبي</span>
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-300 text-slate-700 shrink-0">
        <Award className="w-4 h-4 text-slate-500" />
        <span className="font-heading text-xs font-bold">فضي</span>
      </div>
    );
  }
  if (rank === 4) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-orange-50 border border-orange-200 text-[#9A5B32] shrink-0">
        <Award className="w-4 h-4 text-[#B86F3D]" />
        <span className="font-heading text-xs font-bold">برونزي</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E8F3EC] text-[#006B38] shrink-0">
      <Laugh className="w-4 h-4" />
      <span className="font-heading text-xs font-bold">المركز 5</span>
    </div>
  );
}

export function LeaderboardView({ posts, onOpenPost }: LeaderboardViewProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');

  const topFive = useMemo(() => {
    const scored = posts.map((post) => {
      const bonus =
        period === 'weekly'
          ? post.periodTag?.includes('weekly')
            ? 300
            : 0
          : period === 'monthly'
            ? post.periodTag?.includes('monthly')
              ? 650
              : 150
            : post.periodTag?.includes('yearly')
              ? 1200
              : 300;
      const multiplier = period === 'weekly' ? 1 : period === 'monthly' ? 1.8 : 3.4;
      const displayScore = Math.round(post.reactionsCount * multiplier + bonus);
      return { post, displayScore };
    });

    return scored
      .sort((a, b) => b.displayScore - a.displayScore)
      .slice(0, 5);
  }, [posts, period]);

  const champion = topFive[0];

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pt-3 pb-28 lg:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#131B16]">
            أفضل 5 مواقف مضحكة
          </h1>
          <p className="text-sm text-[#5A655F] mt-1">
            المنشورات الأكثر تفاعلاً وإضحاكاً حسب الفترة المختارة
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#ECEFE9] rounded-2xl self-start sm:self-auto"
          role="tablist"
          aria-label="فترة الترتيب"
        >
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={period === tab.key}
              onClick={() => setPeriod(tab.key)}
              className={`px-4 h-10 rounded-xl text-xs font-heading font-bold whitespace-nowrap shrink-0 transition-colors ${
                period === tab.key
                  ? 'bg-white text-[#006B38] shadow-sm'
                  : 'text-[#5A655F] hover:text-[#131B16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* #1 Diamond Champion Spotlight */}
      {champion && (
        <button
          type="button"
          onClick={() => onOpenPost(champion.post)}
          className="w-full text-right bg-white rounded-3xl border border-[#E3E7E4] overflow-hidden shadow-[0_8px_30px_rgba(14,165,233,0.12)] mb-5 grid grid-cols-1 sm:grid-cols-[220px_1fr] hover:border-sky-300 transition-colors"
        >
          <div className="h-56 sm:h-full bg-[#EEF0ED] relative overflow-hidden">
            {champion.post.mediaUrl ? (
              <img
                src={champion.post.mediaUrl}
                alt={champion.post.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#E8F3EC] text-[#006B38]">
                <Laugh className="w-12 h-12" />
              </div>
            )}
          </div>
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <RankBadge rank={1} />
                <span className="text-xs text-[#5A655F] font-bold tabular-nums">
                  {formatCompactNumber(champion.displayScore)} نقطة ضحك
                </span>
              </div>
              <h2 className="font-heading text-xl font-bold text-[#131B16] leading-snug">
                {champion.post.title}
              </h2>
              <p className="text-sm text-[#5A655F] mt-2 line-clamp-2 leading-relaxed">
                {champion.post.body}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E3E7E4]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={champion.post.authorName} size="sm" />
                <span className="text-xs font-heading font-bold text-[#131B16] truncate">
                  {champion.post.authorName}
                </span>
              </div>
              <span className="text-xs text-[#5A655F]">
                {CATEGORY_LABELS[champion.post.category]}
              </span>
            </div>
          </div>
        </button>
      )}

      {/* Ranks 2-5 Clean Editorial Rows */}
      <div className="bg-white rounded-3xl border border-[#E3E7E4] divide-y divide-[#E3E7E4] overflow-hidden shadow-[0_6px_24px_rgba(19,27,22,0.04)]">
        {topFive.slice(1).map((entry, idx) => {
          const rank = idx + 2;
          return (
            <button
              key={entry.post.id}
              type="button"
              onClick={() => onOpenPost(entry.post)}
              className="w-full p-4 flex items-center gap-3.5 text-right hover:bg-[#F6F7F5] transition-colors"
            >
              <span className="w-7 text-center font-display text-2xl text-[#5A655F] tabular-nums shrink-0">
                {rank}
              </span>
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#EEF0ED] shrink-0">
                {entry.post.mediaUrl ? (
                  <img
                    src={entry.post.mediaUrl}
                    alt={entry.post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#006B38]">
                    <Laugh className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <RankBadge rank={rank} />
                </div>
                <h3 className="font-heading text-sm font-bold text-[#131B16] truncate">
                  {entry.post.title}
                </h3>
                <p className="text-xs text-[#5A655F] mt-0.5 truncate">
                  <span>{entry.post.authorName}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS[entry.post.category]}</span>
                </p>
              </div>
              <div className="text-left shrink-0 space-y-1">
                <div className="flex items-center justify-end gap-1 text-xs font-bold text-[#131B16] tabular-nums">
                  <Heart className="w-3.5 h-3.5 text-[#CF1435]" />
                  <span>{formatCompactNumber(entry.displayScore)}</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-[11px] text-[#5A655F] tabular-nums">
                  <MessageCircle className="w-3 h-3" />
                  <span>{entry.post.commentsCount}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
