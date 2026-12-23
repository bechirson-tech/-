import { useRef, useState } from 'react';
import {
  Sparkles,
  ImagePlus,
  Video,
  Wand2,
  Trash2,
  Send,
  Loader2,
} from 'lucide-react';
import type { AIOrganizedStory, PostCategory, PostItem } from '../types';
import {
  CATEGORY_LABELS,
  WILAYAS,
  compressImageToDataUrl,
  generateSafeId,
} from '../lib/utils';

interface CreateStudioViewProps {
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  authorId: string;
  onPublish: (post: PostItem) => Promise<void> | void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: PostCategory[] = ['comedy', 'sports', 'drama', 'useful'];

const EXPRESSIVE_PRESETS = [
  {
    id: 'preset-cafe',
    label: 'فرحة المقهى',
    url: '/src/assets/images/dz_cafe_football_1797982753537.jpg',
  },
  {
    id: 'preset-slipper',
    label: 'بلغة الجدة',
    url: '/src/assets/images/dz_grandma_slipper_1797982753842.jpg',
  },
  {
    id: 'preset-couscous',
    label: 'قط الكسكسي',
    url: '/src/assets/images/dz_couscous_cat_1797982754052.jpg',
  },
  {
    id: 'preset-traffic',
    label: 'زحام وقهوة',
    url: '/src/assets/images/dz_driver_traffic_1797982753539.jpg',
  },
  {
    id: 'preset-baker',
    label: 'المخبزة',
    url: '/src/assets/images/dz_baker_baguette_1797982754837.jpg',
  },
  {
    id: 'preset-wedding',
    label: 'رقصة العم',
    url: '/src/assets/images/dz_wedding_uncle_1797982754378.jpg',
  },
];

export function CreateStudioView({
  authorName,
  authorHandle,
  authorAvatar,
  authorId,
  onPublish,
  onNotify,
}: CreateStudioViewProps) {
  const [ideaInput, setIdeaInput] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<PostCategory>('comedy');
  const [wilaya, setWilaya] = useState(WILAYAS[0]);
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'none'>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [organizing, setOrganizing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [punchline, setPunchline] = useState('');

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const handleOrganizeWithAI = async () => {
    const seed = ideaInput.trim() || body.trim() || title.trim();
    if (seed.length < 4) {
      setAiError('اكتب فكرة مختصرة عن الموقف أولاً (4 أحرف على الأقل).');
      return;
    }

    setAiError('');
    setOrganizing(true);
    try {
      const res = await fetch('/api/ai/organize-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: seed, category }),
      });
      const data = (await res.json()) as AIOrganizedStory & { error?: string };
      if (!res.ok) {
        setAiError(data.error || 'تعذر تنظيم القصة حالياً.');
        return;
      }
      setTitle(data.title);
      setBody(data.body);
      setCategory(data.category);
      setPunchline(data.punchline);
      onNotify('تم تنظيم فكرتك بأسلوب كوميدي جاهز للنشر.');
    } catch {
      setAiError('تعذر الاتصال بالمساعد الذكي. تحقق من الشبكة وحاول مجدداً.');
    } finally {
      setOrganizing(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 760, 0.74);
      setMediaType('image');
      setMediaUrl(compressed);
    } catch {
      setAiError('تعذر قراءة ملف الصورة.');
    }
  };

  const handleUploadVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setAiError('يرجى اختيار فيديو أقل من 20 ميغابايت.');
      return;
    }
    const url = URL.createObjectURL(file);
    setMediaType('video');
    setMediaUrl(url);
  };

  const handlePublish = async () => {
    if (!title.trim() || !body.trim()) {
      setAiError('يرجى كتابة عنوان وقصة الموقف قبل النشر.');
      return;
    }
    setAiError('');
    setPublishing(true);
    try {
      const newPost: PostItem = {
        id: generateSafeId('post'),
        authorId,
        authorName,
        authorHandle,
        authorAvatar,
        title: title.trim(),
        body: body.trim(),
        category,
        wilaya,
        mediaType,
        mediaUrl,
        visibility: 'public',
        reactionsCount: 0,
        dislikesCount: 0,
        commentsCount: 0,
        createdAtMs: Date.now(),
        periodTag: ['weekly', 'monthly', 'yearly'],
      };
      await onPublish(newPost);
      setIdeaInput('');
      setTitle('');
      setBody('');
      setPunchline('');
      setMediaType('none');
      setMediaUrl('');
      setShowPresets(false);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pt-3 pb-28 lg:pb-12">
      <div className="mb-5">
        <h1 className="font-heading text-2xl font-bold text-[#131B16]">
          استوديو إنشاء المواقف
        </h1>
        <p className="text-sm text-[#5A655F] mt-1">
          شارك موقفك المضحك أو استعن بالمساعد الذكي لترتيب القصة وتوليد صورة معبرة.
        </p>
      </div>

      {/* Built-in AI Assistant Card */}
      <section className="bg-white rounded-3xl border border-[#E3E7E4] p-5 sm:p-6 shadow-[0_6px_24px_rgba(19,27,22,0.04)] mb-5">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E8F3EC] text-[#006B38] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold text-[#131B16]">
              المساعد الذكي لصياغة القصص
            </h2>
            <p className="text-xs text-[#5A655F]">
              اكتب الفكرة بعفوية وسيقوم الذكاء الاصطناعي بتحويلها إلى موقف مرتب مع وصف صورة
            </p>
          </div>
        </div>

        <textarea
          value={ideaInput}
          onChange={(e) => setIdeaInput(e.target.value)}
          rows={3}
          placeholder="مثال: ذهبت لشراء الخبز في الصباح ونسيت المحفظة في البيت فقال لي الخباز..."
          className="w-full rounded-2xl bg-[#F6F7F5] px-4 py-3 text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white resize-none leading-relaxed"
        />

        <div className="flex flex-wrap items-center gap-2.5 mt-3">
          <button
            type="button"
            onClick={handleOrganizeWithAI}
            disabled={organizing}
            className="h-11 px-5 rounded-2xl bg-[#006B38] text-white font-heading text-sm font-bold flex items-center gap-2 hover:bg-[#004F29] disabled:opacity-60 transition-colors"
          >
            {organizing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>{organizing ? 'جارٍ التنظيم...' : 'رتّب الفكرة بالذكاء الاصطناعي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPresets((v) => !v)}
            className="h-11 px-5 rounded-2xl bg-[#FCEBEF] text-[#CF1435] font-heading text-sm font-bold flex items-center gap-2 hover:bg-[#f8dce3] transition-colors"
          >
            <ImagePlus className="w-4 h-4" />
            <span>{showPresets ? 'إخفاء المعرض التعبيري' : 'اختر صورة تعبيرية جاهزة'}</span>
          </button>
        </div>

        {showPresets && (
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {EXPRESSIVE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setMediaType('image');
                  setMediaUrl(preset.url);
                  onNotify(`تم إرفاق صورة "${preset.label}".`);
                }}
                className={`rounded-2xl overflow-hidden border-2 transition-colors ${
                  mediaUrl === preset.url
                    ? 'border-[#006B38]'
                    : 'border-transparent hover:border-[#006B38]/40'
                }`}
              >
                <div className="aspect-[3/4] bg-[#EEF0ED]">
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="py-1 px-1 text-[10px] font-heading font-bold text-[#131B16] truncate bg-[#F6F7F5]">
                  {preset.label}
                </div>
              </button>
            ))}
          </div>
        )}

        {punchline && (
          <p className="mt-3 text-xs text-[#006B38] bg-[#E8F3EC] px-3.5 py-2.5 rounded-xl font-medium">
            قفلة مقترحة: {punchline}
          </p>
        )}

        {aiError && (
          <p className="mt-3 text-xs font-bold text-[#CF1435] bg-[#FCEBEF] px-3.5 py-2.5 rounded-xl">
            {aiError}
          </p>
        )}
      </section>

      {/* Main Post Composer */}
      <section className="bg-white rounded-3xl border border-[#E3E7E4] p-5 sm:p-6 shadow-[0_6px_24px_rgba(19,27,22,0.04)] space-y-4">
        <div>
          <label className="block font-heading text-sm font-bold text-[#131B16] mb-1.5">
            عنوان الموقف
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            placeholder="عنوان جذاب ومضحك..."
            className="w-full h-12 px-4 rounded-2xl bg-[#F6F7F5] text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white transition-colors"
          />
        </div>

        <div>
          <label className="block font-heading text-sm font-bold text-[#131B16] mb-1.5">
            تفاصيل القصة
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            maxLength={1800}
            placeholder="احكِ لنا ما حدث بالتفصيل..."
            className="w-full rounded-2xl bg-[#F6F7F5] px-4 py-3 text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white resize-none leading-relaxed transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-heading text-sm font-bold text-[#131B16] mb-1.5">
              التصنيف
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F6F7F5] rounded-2xl">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`h-10 rounded-xl text-xs font-heading font-bold transition-colors ${
                    category === cat
                      ? 'bg-white text-[#006B38] shadow-sm'
                      : 'text-[#5A655F] hover:text-[#131B16]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-heading text-sm font-bold text-[#131B16] mb-1.5">
              الولاية
            </label>
            <select
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
              className="w-full h-12 px-4 rounded-2xl bg-[#F6F7F5] text-sm font-medium text-[#131B16] border border-transparent focus:border-[#006B38] focus:bg-white"
            >
              {WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Media attachment */}
        <div>
          <label className="block font-heading text-sm font-bold text-[#131B16] mb-2">
            صورة أو فيديو (اختياري)
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="h-11 px-4 rounded-2xl border border-[#E3E7E4] text-sm font-bold text-[#131B16] flex items-center gap-2 hover:bg-[#F6F7F5] transition-colors"
            >
              <ImagePlus className="w-4 h-4 text-[#006B38]" />
              <span>رفع صورة</span>
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="h-11 px-4 rounded-2xl border border-[#E3E7E4] text-sm font-bold text-[#131B16] flex items-center gap-2 hover:bg-[#F6F7F5] transition-colors"
            >
              <Video className="w-4 h-4 text-[#CF1435]" />
              <span>رفع فيديو</span>
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadImage}
              className="hidden"
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleUploadVideo}
              className="hidden"
            />
          </div>

          {mediaType !== 'none' && mediaUrl && (
            <div className="relative mt-3 rounded-2xl overflow-hidden border border-[#E3E7E4] bg-[#F6F7F5] max-w-sm">
              {mediaType === 'video' ? (
                <video src={mediaUrl} controls className="w-full max-h-80 object-cover" />
              ) : (
                <img
                  src={mediaUrl}
                  alt="معاينة الصورة المرفقة"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-80 object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setMediaType('none');
                  setMediaUrl('');
                }}
                className="absolute top-2.5 left-2.5 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                aria-label="إزالة الوسائط"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handlePublish}
          disabled={publishing || !title.trim() || !body.trim()}
          className="w-full h-12 rounded-2xl bg-[#006B38] text-white font-heading text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#004F29] disabled:opacity-45 transition-colors"
        >
          {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rotate-180" />}
          <span>{publishing ? 'جارٍ النشر...' : 'نشر الموقف في الرئيسية'}</span>
        </button>
      </section>
    </div>
  );
}
