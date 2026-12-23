import { useEffect, useRef, useState } from 'react';
import {
  Phone,
  Video,
  ArrowRight,
  Send,
  Smile,
  Image as ImageIcon,
  Edit3,
  Check,
  CheckCheck,
  Mic,
  MicOff,
  VideoOff,
  Volume2,
  PhoneOff,
  X,
} from 'lucide-react';
import type { ChatMessageItem, ContactItem } from '../types';
import {
  QUICK_EMOJIS,
  compressImageToDataUrl,
  formatDuration,
} from '../lib/utils';
import { Avatar } from './Avatar';
import { VoiceNotePlayer, VoiceRecorderButton } from './VoiceRecorder';

interface MessagesViewProps {
  contacts: ContactItem[];
  messagesByContact: Record<string, ChatMessageItem[]>;
  selectedContactId: string | null;
  onSelectContact: (contactId: string | null) => void;
  onRenameContact: (contactId: string, newName: string) => void;
  onSendMessage: (payload: {
    contactId: string;
    type: ChatMessageItem['type'];
    text?: string;
    mediaUrl?: string;
    voiceDuration?: number;
  }) => void;
}

export function MessagesView({
  contacts,
  messagesByContact,
  selectedContactId,
  onSelectContact,
  onRenameContact,
  onSendMessage,
}: MessagesViewProps) {
  const [draft, setDraft] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [callState, setCallState] = useState<{
    mode: 'voice' | 'video';
    contact: ContactItem;
  } | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const photoRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeContact =
    contacts.find((c) => c.id === selectedContactId) || null;
  const activeMessages = activeContact
    ? messagesByContact[activeContact.id] || []
    : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, selectedContactId]);

  useEffect(() => {
    if (!callState) {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState]);

  const handleSendText = () => {
    if (!activeContact || !draft.trim()) return;
    onSendMessage({
      contactId: activeContact.id,
      type: 'text',
      text: draft.trim(),
    });
    setDraft('');
    setShowEmojis(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeContact) return;
    try {
      const compressed = await compressImageToDataUrl(file, 640, 0.72);
      onSendMessage({
        contactId: activeContact.id,
        type: 'image',
        mediaUrl: compressed,
        text: 'صورة مرسلة',
      });
    } catch {
      // Ignore invalid image silently
    }
  };

  const startRename = (contact: ContactItem) => {
    setRenamingId(contact.id);
    setRenameValue(contact.displayName);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const clean = renameValue.trim();
    if (clean) {
      onRenameContact(renamingId, clean);
    }
    setRenamingId(null);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 pt-3 pb-24 lg:pb-8">
      <div className="bg-white rounded-3xl border border-[#E3E7E4] shadow-[0_6px_24px_rgba(19,27,22,0.04)] overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] min-h-[calc(100vh-180px)] lg:min-h-[680px]">
        {/* Contacts List */}
        <aside
          className={`border-l border-[#E3E7E4] flex flex-col ${
            activeContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="px-5 py-4 border-b border-[#E3E7E4]">
            <h2 className="font-heading text-lg font-bold text-[#131B16]">
              المحادثات
            </h2>
            <p className="text-xs text-[#5A655F] mt-0.5">
              العائلة والأصدقاء · اضغط القلم لإعادة تسمية أي جهة اتصال
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EEF0ED]">
            {contacts.map((contact) => {
              const isSelected = contact.id === activeContact?.id;
              return (
                <div
                  key={contact.id}
                  onClick={() => onSelectContact(contact.id)}
                  className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#E8F3EC]/70' : 'hover:bg-[#F6F7F5]'
                  }`}
                >
                  <Avatar name={contact.displayName} src={contact.avatarUrl} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-sm font-bold text-[#131B16] truncate">
                        {contact.displayName}
                      </h3>
                      <span className="text-[11px] text-[#5A655F] shrink-0 tabular-nums">
                        {contact.lastTime}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-xs text-[#5A655F] truncate">
                        {contact.lastMessage}
                      </p>
                      {contact.unreadCount > 0 && !isSelected && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#006B38] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {contact.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Active Conversation */}
        <section
          className={`flex flex-col bg-[#F1F4F0] ${
            !activeContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activeContact ? (
            <>
              {/* Chat Header */}
              <div className="bg-white px-4 py-3 border-b border-[#E3E7E4] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectContact(null)}
                    className="md:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F6F7F5] text-[#131B16] shrink-0"
                    aria-label="العودة للمحادثات"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  <Avatar
                    name={activeContact.displayName}
                    src={activeContact.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    {renamingId === activeContact.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename();
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          autoFocus
                          className="h-9 px-2.5 rounded-xl border border-[#006B38] text-sm font-bold text-[#131B16] w-36 sm:w-44"
                        />
                        <button
                          type="button"
                          onClick={commitRename}
                          className="w-9 h-9 rounded-xl bg-[#006B38] text-white flex items-center justify-center shrink-0"
                          aria-label="حفظ الاسم الجديد"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-heading text-sm font-bold text-[#131B16] truncate">
                          {activeContact.displayName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => startRename(activeContact)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] hover:text-[#006B38] shrink-0"
                          title="إعادة تسمية جهة الاتصال"
                          aria-label="إعادة تسمية جهة الاتصال"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <p className="text-xs text-[#5A655F] truncate">
                      {activeContact.statusText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMuted(false);
                      setCameraOff(false);
                      setCallState({ mode: 'voice', contact: activeContact });
                    }}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[#006B38] hover:bg-[#E8F3EC] transition-colors"
                    aria-label="مكالمة صوتية"
                    title="مكالمة صوتية"
                  >
                    <Phone className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMuted(false);
                      setCameraOff(false);
                      setCallState({ mode: 'video', contact: activeContact });
                    }}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[#006B38] hover:bg-[#E8F3EC] transition-colors"
                    aria-label="مكالمة فيديو"
                    title="مكالمة فيديو"
                  >
                    <Video className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 max-h-[56vh] md:max-h-[520px]">
                {activeMessages.map((msg) => {
                  const isMe = msg.sender === 'me';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMe ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                          isMe
                            ? 'bg-[#006B38] text-white rounded-tr-md'
                            : 'bg-white text-[#131B16] rounded-tl-md border border-[#E3E7E4]'
                        }`}
                      >
                        {msg.type === 'image' && msg.mediaUrl && (
                          <img
                            src={msg.mediaUrl}
                            alt="صورة في المحادثة"
                            referrerPolicy="no-referrer"
                            className="rounded-xl mb-2 max-h-60 w-full object-cover"
                          />
                        )}

                        {msg.type === 'voice' && (
                          <div className="py-1">
                            <VoiceNotePlayer
                              duration={msg.voiceDuration || 5}
                              audioUrl={msg.mediaUrl}
                              inverted={isMe}
                            />
                          </div>
                        )}

                        {msg.type === 'text' && msg.text && (
                          <p className="text-sm leading-relaxed break-words">
                            {msg.text}
                          </p>
                        )}

                        <div
                          className={`mt-1 flex items-center gap-1 text-[10px] tabular-nums ${
                            isMe ? 'text-white/80 justify-end' : 'text-[#5A655F]'
                          }`}
                        >
                          <span>{msg.timeLabel}</span>
                          {isMe && <CheckCheck className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Emoji Picker Row */}
              {showEmojis && (
                <div className="bg-white border-t border-[#E3E7E4] px-3 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                      className="w-10 h-10 rounded-xl hover:bg-[#F6F7F5] text-xl flex items-center justify-center shrink-0"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Composer */}
              <div className="bg-white border-t border-[#E3E7E4] p-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowEmojis((v) => !v)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] shrink-0"
                  aria-label="إيموجي"
                >
                  <Smile className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => photoRef.current?.click()}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] shrink-0"
                  aria-label="إرسال صورة"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendText();
                    }
                  }}
                  placeholder="اكتب رسالة..."
                  className="flex-1 h-11 px-4 rounded-full bg-[#F6F7F5] text-sm text-[#131B16] placeholder:text-[#5A655F] border border-transparent focus:border-[#006B38] focus:bg-white transition-colors"
                />

                <VoiceRecorderButton
                  compact
                  onRecorded={(duration, audioUrl) =>
                    onSendMessage({
                      contactId: activeContact.id,
                      type: 'voice',
                      voiceDuration: duration,
                      mediaUrl: audioUrl,
                      text: `تسجيل صوتي (${formatDuration(duration)})`,
                    })
                  }
                />

                <button
                  type="button"
                  onClick={handleSendText}
                  disabled={!draft.trim()}
                  className="w-11 h-11 rounded-full bg-[#006B38] text-white flex items-center justify-center shrink-0 hover:bg-[#004F29] disabled:opacity-40 transition-colors"
                  aria-label="إرسال"
                >
                  <Send className="w-4 h-4 rotate-180" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <p className="font-heading text-lg font-bold text-[#131B16]">
                اختر محادثة لبدء الدردشة
              </p>
              <p className="text-sm text-[#5A655F] mt-1">
                يمكنك إرسال النصوص والصور والتسجيلات الصوتية وإجراء المكالمات.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Interactive Voice / Video Call Overlay */}
      {callState && (
        <div
          className="fixed inset-0 z-50 bg-[#0E1A14] text-white flex flex-col items-center justify-between py-14 px-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm flex items-center justify-between">
            <span className="text-xs font-heading font-bold text-white/75">
              {callState.mode === 'video' ? 'مكالمة فيديو' : 'مكالمة صوتية'}
            </span>
            <button
              type="button"
              onClick={() => setCallState(null)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
              aria-label="تصغير"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-40 h-40 rounded-full bg-[#006B38] animate-call-ring" />
              <Avatar
                name={callState.contact.displayName}
                src={callState.contact.avatarUrl}
                size="xl"
                className="relative w-28 h-28 text-3xl border-4 border-white/20"
              />
            </div>
            <h2 className="mt-6 font-heading text-2xl font-bold">
              {callState.contact.displayName}
            </h2>
            <p className="mt-2 text-sm text-white/75 tabular-nums">
              {callSeconds < 2 ? 'جارٍ الاتصال...' : formatDuration(callSeconds)}
            </p>
            {callState.mode === 'video' && (
              <p className="mt-3 text-xs text-white/60">
                {cameraOff ? 'الكاميرا متوقفة مؤقتاً' : 'معاينة الفيديو نشطة'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                muted ? 'bg-white text-[#131B16]' : 'bg-white/15 hover:bg-white/25'
              }`}
              aria-label={muted ? 'تشغيل الميكروفون' : 'كتم الصوت'}
            >
              {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {callState.mode === 'video' && (
              <button
                type="button"
                onClick={() => setCameraOff((v) => !v)}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                  cameraOff ? 'bg-white text-[#131B16]' : 'bg-white/15 hover:bg-white/25'
                }`}
                aria-label={cameraOff ? 'تشغيل الكاميرا' : 'إيقاف الكاميرا'}
              >
                {cameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpeakerOn((v) => !v)}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                speakerOn ? 'bg-white/25' : 'bg-white/10'
              }`}
              aria-label="مكبر الصوت"
            >
              <Volume2 className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => setCallState(null)}
              className="w-16 h-14 rounded-full bg-[#CF1435] hover:bg-[#b0102c] flex items-center justify-center transition-colors"
              aria-label="إنهاء المكالمة"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
