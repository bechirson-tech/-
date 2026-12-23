import { X, MessageCircle, PlusSquare, Trophy, User, Smile } from 'lucide-react';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const GUIDE_ITEMS = [
  {
    icon: Smile,
    title: 'الرئيسية — تصفح المواقف المضحكة',
    desc: 'مرّر عمودياً بين أطرف القصص الواقعية، صوّت بالتفاعلات التعبيرية، احفظ ما يعجبك، أو علّق بالنص والصورة والصوت وبطاقات GIF.',
  },
  {
    icon: MessageCircle,
    title: 'الرسائل — دردشة مع العائلة والأصدقاء',
    desc: 'راسل أحبابك، غيّر أسماء جهات الاتصال كما تحب، أرسل الصور والتسجيلات الصوتية، وجرّب أزرار الاتصال الصوتي والمرئي.',
  },
  {
    icon: PlusSquare,
    title: 'إنشاء — استوديو المواقف والمساعد الذكي',
    desc: 'اكتب فكرتك البسيطة ودع المساعد الذكي يرتّبها بأسلوب ساخر ويولّد لها صورة تعبيرية جاهزة للنشر.',
  },
  {
    icon: Trophy,
    title: 'أفضل 5 — لوحة الأبطال المضحكين',
    desc: 'تابع أطرف خمسة منشورات حسب الأسبوع أو الشهر أو السنة مع شارات الألماسي والذهبي والفضي والبرونزي.',
  },
  {
    icon: User,
    title: 'حسابي — منشوراتك وإعداداتك',
    desc: 'سجّل الدخول بـ Google لحفظ منشوراتك ومفضلاتك وتعديل اسمك وصورتك وإعدادات الخصوصية والإشعارات.',
  },
];

export function QuickGuideModal({ open, onClose }: QuickGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-sheet-up max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E3E7E4]">
          <div>
            <h2 id="guide-title" className="font-heading text-xl font-bold text-[#131B16]">
              دليل الاستخدام السريع
            </h2>
            <p className="text-sm text-[#5A655F] mt-0.5">
              تعرف على أقسام ضحكني DZ في ثوانٍ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#F6F7F5] text-[#5A655F] transition-colors"
            aria-label="إغلاق الدليل"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-[#E3E7E4] mt-2">
          {GUIDE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 py-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8F3EC] text-[#006B38] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-[#131B16]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5A655F] leading-relaxed mt-1">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full h-12 rounded-2xl bg-[#006B38] text-white font-heading font-bold text-sm hover:bg-[#004F29] transition-colors"
        >
          فهمت، لنبدأ الضحك
        </button>
      </div>
    </div>
  );
}
