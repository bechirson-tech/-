import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Play, Pause } from 'lucide-react';
import { formatDuration } from '../lib/utils';

interface VoiceRecorderButtonProps {
  onRecorded: (durationSec: number, audioUrl?: string) => void;
  compact?: boolean;
}

export function VoiceRecorderButton({ onRecorded, compact = false }: VoiceRecorderButtonProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    setRecording(false);
    setElapsed(0);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : undefined;
          onRecorded(duration, result && result.length < 220000 ? result : undefined);
        };
        reader.onerror = () => onRecorded(duration);
        reader.readAsDataURL(blob);
        recorder.stream.getTracks().forEach((t) => t.stop());
      };
      recorder.stop();
    } else {
      onRecorded(duration);
    }
  };

  const startRecording = async () => {
    startTimeRef.current = Date.now();
    setElapsed(0);
    setRecording(true);
    chunksRef.current = [];

    timerRef.current = window.setInterval(() => {
      setElapsed(Math.round((Date.now() - startTimeRef.current) / 1000));
    }, 300);

    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.start();
      }
    } catch {
      // Gracefully keep simulated voice-note duration recording when mic permission is unavailable
      mediaRecorderRef.current = null;
    }
  };

  if (recording) {
    return (
      <button
        type="button"
        onClick={stopRecording}
        className="flex items-center gap-2 px-3 h-11 rounded-full bg-[#CF1435] text-white text-xs font-bold shrink-0 hover:bg-[#b0102c] transition-colors"
        aria-label="إيقاف التسجيل الصوتي"
      >
        <Square className="w-3.5 h-3.5 fill-current" />
        <span className="tabular-nums">{formatDuration(elapsed)}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={startRecording}
      className={`flex items-center justify-center rounded-full text-[#006B38] hover:bg-[#E8F3EC] transition-colors shrink-0 ${
        compact ? 'w-11 h-11' : 'gap-1.5 px-3 h-11 bg-[#E8F3EC]/70 text-xs font-bold'
      }`}
      aria-label="تسجيل ملاحظة صوتية"
      title="تسجيل ملاحظة صوتية"
    >
      <Mic className="w-4 h-4" />
      {!compact && <span>صوت</span>}
    </button>
  );
}

interface VoiceNotePlayerProps {
  duration: number;
  audioUrl?: string;
  inverted?: boolean;
}

const WAVE_BARS = [35, 65, 90, 55, 80, 100, 45, 70, 85, 50, 65, 40, 75, 55, 35, 60];

export function VoiceNotePlayer({ duration, audioUrl, inverted = false }: VoiceNotePlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      audioRef.current?.pause();
      return;
    }

    setPlaying(true);
    setProgress(0);

    if (audioUrl) {
      try {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.play().catch(() => {});
        audio.onended = () => {
          setPlaying(false);
          setProgress(100);
        };
      } catch {
        // Fallback visual playback progress
      }
    }

    const totalMs = Math.max(1500, duration * 1000);
    const stepMs = 120;
    let passed = 0;
    intervalRef.current = window.setInterval(() => {
      passed += stepMs;
      const pct = Math.min(100, (passed / totalMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setPlaying(false);
        if (intervalRef.current) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    }, stepMs);
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[180px] max-w-[260px]">
      <button
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          inverted
            ? 'bg-white/20 text-white hover:bg-white/30'
            : 'bg-[#006B38] text-white hover:bg-[#004F29]'
        }`}
        aria-label={playing ? 'إيقاف التشغيل' : 'تشغيل الرسالة الصوتية'}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-[-1px]" />}
      </button>

      <div className="flex-1 flex items-center gap-0.5 h-7" aria-hidden="true">
        {WAVE_BARS.map((height, idx) => {
          const active = (idx / WAVE_BARS.length) * 100 <= progress;
          return (
            <span
              key={idx}
              style={{ height: `${Math.max(24, height)}%` }}
              className={`flex-1 rounded-full transition-colors ${
                inverted
                  ? active
                    ? 'bg-white'
                    : 'bg-white/35'
                  : active
                    ? 'bg-[#006B38]'
                    : 'bg-[#006B38]/25'
              }`}
            />
          );
        })}
      </div>

      <span
        className={`text-xs font-medium tabular-nums shrink-0 ${
          inverted ? 'text-white/90' : 'text-[#5A655F]'
        }`}
      >
        {formatDuration(duration)}
      </span>
    </div>
  );
}
