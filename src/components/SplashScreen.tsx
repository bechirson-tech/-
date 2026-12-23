import { useEffect, useState } from 'react';
import { CartoonSplashLogo } from './BrandMark';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1650);
    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, 2200);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(onFinish, 280);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#F6F7F5] ${
        exiting ? 'animate-splash-exit' : ''
      }`}
      role="dialog"
      aria-label="شاشة الترحيب ضحكني DZ"
    >
      {/* Clean geometric Algerian-flag inspired split panels */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[#006B38]/[0.07]" />
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#CF1435]/[0.07]" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#006B38]/[0.09]" />
      </div>

      <div className="relative z-10 flex flex-col items-center px-6 text-center animate-splash-pop">
        <CartoonSplashLogo />
        <p className="mt-6 font-heading text-lg font-bold text-[#131B16]">
          أطرف المواقف اليومية بروح جزائرية أصيلة
        </p>
        <p className="mt-1.5 text-sm text-[#5A655F]">
          قصص حقيقية · تفاعل سريع · دردشة مع الأحباب
        </p>

        <button
          type="button"
          onClick={handleSkip}
          className="mt-8 px-6 py-2.5 text-sm font-bold text-[#006B38] bg-white border border-[#006B38]/25 rounded-full hover:bg-[#E8F3EC] transition-colors min-h-[44px]"
        >
          الدخول مباشرة
        </button>
      </div>
    </div>
  );
}
