import { useRef, useState } from 'react';
import {
  Camera,
  Settings,
  Bookmark,
  Grid,
  Users,
  LogIn,
  LogOut,
  Check,
  Shield,
  Bell,
  Eye,
} from 'lucide-react';
import type { FriendItem, PostItem, UserSettings } from '../types';
import {
  CATEGORY_LABELS,
  WILAYAS,
  compressImageToDataUrl,
  formatCompactNumber,
} from '../lib/utils';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  isAuthenticated: boolean;
  userEmail?: string | null;
  settings: UserSettings;
  myPosts: PostItem[];
  savedPosts: PostItem[];
  friends: FriendItem[];
  followersCount: number;
  totalLikes: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onOpenPost: (post: PostItem) => void;
  onMessageFriend: (friend: FriendItem) => void;
}

type ProfileTab = 'posts' | 'saved' | 'friends' | 'settings';

export function ProfileView({
  isAuthenticated,
  userEmail,
  settings,
  myPosts,
  savedPosts,
  friends,
  followersCount,
  totalLikes,
  onSignIn,
  onSignOut,
  onUpdateSettings,
  onOpenPost,
  onMessageFriend,
}: ProfileViewProps) {
  const [subTab, setSubTab] = useState<ProfileTab>('posts');
  const [nameDraft, setNameDraft] = useState(settings.displayName);
  const [bioDraft, setBioDraft] = useState(settings.bio);
  const [wilayaDraft, setWilayaDraft] = useState(settings.wilaya);
  const [savedNotice, setSavedNotice] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 320, 0.78);
      onUpdateSettings({ avatarUrl: compressed });
    } catch {
      // ignore invalid file
    }
  };

  const handleSaveProfileForm = () => {
    onUpdateSettings({
      displayName: nameDraft.trim() || settings.displayName,
      bio: bioDraft.trim(),
      wilaya: wilayaDraft,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pt-3 pb-28 lg:pb-12">
      {/* Profile Hero Card */}
      <section className="bg-white rounded-3xl border border-[#E3E7E4] p-6 shadow-[0_6px_24px_rgba(19,27,22,0.04)] mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative self-start">
            <Avatar
              name={settings.displayName}
              src={settings.avatarUrl}
              size="xl"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute -bottom-1 -left-1 w-9 h-9 rounded-full bg-[#006B38] text-white border-2 border-white flex items-center justify-center hover:bg-[#004F29] transition-colors"
              aria-label="تغيير صورة الملف الشخصي"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-heading text-xl font-bold text-[#131B16]">
                  {settings.displayName}
                </h1>
                <p className="text-xs text-[#5A655F] mt-0.5">
                  <span dir="ltr">{settings.handle}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{settings.wilaya}</span>
                </p>
              </div>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="h-10 px-4 rounded-xl bg-[#F6F7F5] text-[#131B16] text-xs font-heading font-bold flex items-center gap-1.5 hover:bg-[#ECEFE9] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>خروج</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="h-10 px-4 rounded-xl bg-[#006B38] text-white text-xs font-heading font-bold flex items-center gap-1.5 hover:bg-[#004F29] transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>دخول بـ Google</span>
                </button>
              )}
            </div>

            <p className="text-sm text-[#2B352F] mt-2.5 leading-relaxed">
              {settings.bio || 'أشارك أطرف المواقف اليومية من قلب الجزائر.'}
            </p>
            {isAuthenticated && userEmail && (
              <p className="text-xs text-[#5A655F] mt-1" dir="ltr">
                {userEmail}
              </p>
            )}
          </div>
        </div>

        {/* Clean Unboxed KPI Row */}
        <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#E3E7E4] text-center">
          <div>
            <div className="font-heading text-xl font-bold text-[#131B16] tabular-nums">
              {myPosts.length}
            </div>
            <div className="text-xs text-[#5A655F] mt-0.5">المنشورات</div>
          </div>
          <div>
            <div className="font-heading text-xl font-bold text-[#131B16] tabular-nums">
              {formatCompactNumber(followersCount)}
            </div>
            <div className="text-xs text-[#5A655F] mt-0.5">المتابعون</div>
          </div>
          <div>
            <div className="font-heading text-xl font-bold text-[#131B16] tabular-nums">
              {formatCompactNumber(totalLikes)}
            </div>
            <div className="text-xs text-[#5A655F] mt-0.5">إجمالي الإعجابات</div>
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div
        className="grid grid-cols-4 gap-1 p-1 bg-[#ECEFE9] rounded-2xl mb-5"
        role="tablist"
      >
        {(
          [
            { key: 'posts', label: 'منشوراتي', icon: Grid },
            { key: 'saved', label: 'المحفوظات', icon: Bookmark },
            { key: 'friends', label: 'الأصدقاء', icon: Users },
            { key: 'settings', label: 'الإعدادات', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.key)}
              className={`h-11 rounded-xl text-xs font-heading font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-[#006B38] shadow-sm'
                  : 'text-[#5A655F] hover:text-[#131B16]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Posts / Saved Grids */}
      {(subTab === 'posts' || subTab === 'saved') && (() => {
        const list = subTab === 'posts' ? myPosts : savedPosts;
        if (list.length === 0) {
          return (
            <div className="bg-white rounded-3xl border border-[#E3E7E4] p-10 text-center">
              <p className="font-heading text-base font-bold text-[#131B16]">
                {subTab === 'posts' ? 'لم تنشر أي موقف بعد' : 'لا توجد منشورات محفوظة بعد'}
              </p>
              <p className="text-sm text-[#5A655F] mt-1">
                {subTab === 'posts'
                  ? 'انتقل إلى تبويب الإنشاء لمشاركة أول قصة مضحكة.'
                  : 'اضغط على أيقونة الحفظ في أي منشور للرجوع إليه لاحقاً.'}
              </p>
            </div>
          );
        }
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {list.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post)}
                className="group bg-white rounded-2xl border border-[#E3E7E4] overflow-hidden text-right hover:border-[#006B38] transition-colors"
              >
                <div className="aspect-[3/4] bg-[#EEF0ED] overflow-hidden">
                  {post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full p-3 flex items-center justify-center text-center text-xs font-heading font-bold text-[#006B38] bg-[#E8F3EC]">
                      {post.title}
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="font-heading text-xs font-bold text-[#131B16] line-clamp-1">
                    {post.title}
                  </p>
                  <p className="text-[11px] text-[#5A655F] mt-0.5 tabular-nums">
                    {CATEGORY_LABELS[post.category]} · {formatCompactNumber(post.reactionsCount)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        );
      })()}

      {/* Friends List */}
      {subTab === 'friends' && (
        <div className="bg-white rounded-3xl border border-[#E3E7E4] divide-y divide-[#E3E7E4] overflow-hidden">
          {friends.map((friend) => (
            <div key={friend.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={friend.name} src={friend.avatarUrl} size="md" />
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-bold text-[#131B16] truncate">
                    {friend.name}
                  </h3>
                  <p className="text-xs text-[#5A655F] truncate">
                    {friend.wilaya} · {friend.mutualCount} أصدقاء مشتركين
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onMessageFriend(friend)}
                className="h-10 px-4 rounded-xl bg-[#E8F3EC] text-[#006B38] text-xs font-heading font-bold hover:bg-[#d8ebdf] shrink-0 transition-colors"
              >
                مراسلة
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Settings Panel */}
      {subTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-[#E3E7E4] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-heading text-base font-bold text-[#131B16] mb-3">
              معلومات الحساب
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-heading font-bold text-[#5A655F] mb-1">
                  الاسم المعروض
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full h-11 px-4 rounded-2xl bg-[#F6F7F5] text-sm text-[#131B16] border border-transparent focus:border-[#006B38] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-heading font-bold text-[#5A655F] mb-1">
                  نبذة مختصرة
                </label>
                <textarea
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F5] text-sm text-[#131B16] border border-transparent focus:border-[#006B38] focus:bg-white resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-heading font-bold text-[#5A655F] mb-1">
                  الولاية
                </label>
                <select
                  value={wilayaDraft}
                  onChange={(e) => setWilayaDraft(e.target.value)}
                  className="w-full h-11 px-4 rounded-2xl bg-[#F6F7F5] text-sm text-[#131B16] border border-transparent focus:border-[#006B38] focus:bg-white"
                >
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleSaveProfileForm}
                className="h-11 px-6 rounded-2xl bg-[#006B38] text-white font-heading text-sm font-bold flex items-center gap-2 hover:bg-[#004F29] transition-colors"
              >
                {savedNotice ? <Check className="w-4 h-4" /> : null}
                <span>{savedNotice ? 'تم حفظ التعديلات' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E3E7E4] space-y-3">
            <h2 className="font-heading text-base font-bold text-[#131B16]">
              الخصوصية والتنبيهات
            </h2>

            {[
              {
                key: 'isPrivate' as const,
                icon: Shield,
                title: 'حساب خاص',
                desc: 'السماح للمتابعين المعتمدين فقط برؤية منشوراتك الجديدة',
                value: settings.isPrivate,
              },
              {
                key: 'notificationsEnabled' as const,
                icon: Bell,
                title: 'الإشعارات',
                desc: 'تنبيهات عند التفاعلات والتعليقات والرسائل الجديدة',
                value: settings.notificationsEnabled,
              },
              {
                key: 'showInteractionBar' as const,
                icon: Eye,
                title: 'شريط التفاعل على المنشورات',
                desc: 'إظهار أزرار التفاعل وعدم الإعجاب والحفظ والمشاركة أسفل كل قصة',
                value: settings.showInteractionBar,
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="w-5 h-5 text-[#006B38] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-heading text-sm font-bold text-[#131B16]">
                        {row.title}
                      </p>
                      <p className="text-xs text-[#5A655F] mt-0.5">{row.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={row.value}
                    onClick={() => onUpdateSettings({ [row.key]: !row.value })}
                    className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${
                      row.value ? 'bg-[#006B38]' : 'bg-[#CFD5D1]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        row.value ? 'left-1' : 'left-6'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
