import type { PostCategory, ReactionKey } from '../types';

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  comedy: 'كوميديا',
  sports: 'رياضة',
  drama: 'دراما',
  useful: 'مفيد',
};

export const WILAYAS = [
  'الجزائر العاصمة',
  'وهران',
  'قسنطينة',
  'عنابة',
  'سطيف',
  'تلمسان',
  'بجاية',
  'تيزي وزو',
  'البليدة',
  'باتنة',
  'بسكرة',
  'ورقلة',
];

export const REACTION_META: Record<
  ReactionKey,
  { emoji: string; label: string; colorClass: string }
> = {
  laugh: { emoji: '😂', label: 'ضحك', colorClass: 'text-[#006B38]' },
  rofl: { emoji: '🤣', label: 'مت ضحك', colorClass: 'text-[#CF1435]' },
  love: { emoji: '❤️', label: 'أحببته', colorClass: 'text-[#CF1435]' },
  wow: { emoji: '😮', label: 'مفاجئ', colorClass: 'text-amber-600' },
  applause: { emoji: '👏', label: 'برافو', colorClass: 'text-[#006B38]' },
};

export const DISLIKE_REASONS = [
  'غير مضحك بالنسبة لي',
  'قصة مكررة',
  'خارج التصنيف',
  'محتوى مزعج أو مبالغ فيه',
];

export const REPORT_REASONS = [
  'محتوى مسيء أو غير لائق',
  'تنمر أو إساءة لشخص',
  'معلومات مضللة',
  'إعلان مزعج أو سبام',
];

export const QUICK_EMOJIS = ['😂', '🤣', '🔥', '👏', '❤️', '😅', '🤦', '☕', '⚽', '✨'];

export interface GifCardMeta {
  id: string;
  label: string;
  sublabel: string;
  emoji: string;
  bgClass: string;
  textClass: string;
}

export const GIF_LIBRARY: GifCardMeta[] = [
  {
    id: 'gif-laugh-tears',
    label: 'ضحك حتى البكاء',
    sublabel: 'موقف أسطوري',
    emoji: '🤣',
    bgClass: 'bg-gradient-to-br from-[#E8F3EC] to-[#D1EBDB]',
    textClass: 'text-[#004F29]',
  },
  {
    id: 'gif-chai-shock',
    label: 'صدمة الشاي',
    sublabel: 'يا لطيف',
    emoji: '☕😮',
    bgClass: 'bg-gradient-to-br from-[#FCEBEF] to-[#F7D3DC]',
    textClass: 'text-[#960D25]',
  },
  {
    id: 'gif-goal-dz',
    label: 'هدف في الدقيقة 90',
    sublabel: 'فرحة المقهى',
    emoji: '⚽🔥',
    bgClass: 'bg-gradient-to-br from-[#006B38] to-[#004F29]',
    textClass: 'text-white',
  },
  {
    id: 'gif-slipper-run',
    label: 'الفرار الكبير',
    sublabel: 'أنقذ نفسك',
    emoji: '🏃💨',
    bgClass: 'bg-gradient-to-br from-amber-100 to-amber-200',
    textClass: 'text-amber-900',
  },
  {
    id: 'gif-bravo',
    label: 'تصفيق حار',
    sublabel: 'إبداع حقيقي',
    emoji: '👏👏',
    bgClass: 'bg-gradient-to-br from-slate-100 to-slate-200',
    textClass: 'text-slate-800',
  },
  {
    id: 'gif-calm-coffee',
    label: 'هدوء أعصاب',
    sublabel: 'ولا يهمك',
    emoji: '😎☕',
    bgClass: 'bg-gradient-to-br from-sky-100 to-sky-200',
    textClass: 'text-sky-900',
  },
];

export function formatRelativeArabicTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} س`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'أمس';
  if (diffDays < 30) return `منذ ${diffDays} ي`;
  return `منذ ${Math.floor(diffDays / 30)} ش`;
}

export function formatClockArabic(date = new Date()): string {
  return date.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}م`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}ألف`;
  return num.toString();
}

export function generateSafeId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`;
}

export function getAvatarInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'ض';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`;
  }
  return clean.slice(0, 2);
}

/**
 * Compresses an image file or data URL on a canvas so it stays lightweight
 * and fits comfortably inside Firestore document boundaries.
 */
export async function compressImageToDataUrl(
  input: File | string,
  maxWidth = 760,
  quality = 0.72,
): Promise<string> {
  const src =
    typeof input === 'string'
      ? input
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
          reader.readAsDataURL(input);
        });

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / Math.max(img.width, img.height, 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', quality);
      resolve(out);
    };
    img.onerror = () => reject(new Error('تعذر معالجة الصورة'));
    img.src = src;
  });
}

export function sanitizeHandle(raw: string): string {
  const base = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_.\-]/g, '');
  return base || `user_${Date.now().toString(36).slice(-4)}`;
}
