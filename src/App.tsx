import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  MessageCircle,
  PlusSquare,
  Trophy,
  User,
  HelpCircle,
  X,
  LogIn,
} from 'lucide-react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';

import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  CATEGORY_LABELS,
  formatClockArabic,
  formatCompactNumber,
  generateSafeId,
  sanitizeHandle,
} from './lib/utils';
import {
  SEED_COMMENTS,
  SEED_CONTACTS,
  SEED_FRIENDS,
  SEED_MESSAGES,
  SEED_POSTS,
} from './data/seedData';
import type {
  AppTab,
  ChatMessageItem,
  CommentItem,
  ContactItem,
  FriendItem,
  PostItem,
  ReactionKey,
  UserSettings,
} from './types';

import { AbstractLogoIcon } from './components/BrandMark';
import { SplashScreen } from './components/SplashScreen';
import { QuickGuideModal } from './components/QuickGuideModal';
import { FeedView } from './components/FeedView';
import { CommentSheet } from './components/CommentSheet';
import { MessagesView } from './components/MessagesView';
import { CreateStudioView } from './components/CreateStudioView';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { Avatar } from './components/Avatar';

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'زائر ضحكني',
  handle: '@dahakni_dz',
  bio: 'أحب جمع أطرف المواقف الواقعية ومشاركتها مع الأصدقاء.',
  wilaya: 'الجزائر العاصمة',
  avatarUrl: '',
  isPrivate: false,
  notificationsEnabled: true,
  showInteractionBar: true,
};

const NAV_ITEMS: Array<{
  key: AppTab;
  label: string;
  icon: typeof Home;
}> = [
  { key: 'feed', label: 'الرئيسية', icon: Home },
  { key: 'messages', label: 'الرسائل', icon: MessageCircle },
  { key: 'create', label: 'إنشاء', icon: PlusSquare },
  { key: 'leaderboard', label: 'أفضل 5', icon: Trophy },
  { key: 'profile', label: 'حسابي', icon: User },
];

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('feed');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  const [posts, setPosts] = useState<PostItem[]>(SEED_POSTS);
  const [commentsByPost, setCommentsByPost] =
    useState<Record<string, CommentItem[]>>(SEED_COMMENTS);
  const [activeReactions, setActiveReactions] = useState<Record<string, ReactionKey>>({});
  const [dislikedPostIds, setDislikedPostIds] = useState<Record<string, string>>({});
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(
    new Set(['post-grandma-slipper']),
  );
  const [followedIds, setFollowedIds] = useState<Set<string>>(
    new Set(['creator-amine']),
  );

  const [contacts, setContacts] = useState<ContactItem[]>(SEED_CONTACTS);
  const [messagesByContact, setMessagesByContact] =
    useState<Record<string, ChatMessageItem[]>>(SEED_MESSAGES);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    SEED_CONTACTS[0].id,
  );

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [commentPost, setCommentPost] = useState<PostItem | null>(null);
  const [detailPost, setDetailPost] = useState<PostItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((cur) => (cur === message ? null : cur));
    }, 3000);
  }, []);

  // Boot connectivity check
  useEffect(() => {
    testConnection();
  }, []);

  // Auth readiness listener + load user & public Firestore records
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) return;

      const uid = user.uid;
      try {
        const userRef = doc(db, 'users', uid);
        const profileRef = doc(db, 'publicProfiles', uid);
        const [userSnap, profileSnap] = await Promise.all([
          getDoc(userRef),
          getDoc(profileRef),
        ]);

        const fallbackName = user.displayName || 'مستخدم ضحكني';
        const fallbackHandle = `@${sanitizeHandle(user.email?.split('@')[0] || fallbackName)}`;
        const fallbackAvatar = user.photoURL || '';

        if (!userSnap.exists()) {
          await setDoc(userRef, {
            userId: uid,
            email: user.email || '',
            displayName: fallbackName,
            avatarUrl: fallbackAvatar,
            isPrivate: false,
            notificationsEnabled: true,
            showInteractionBar: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!profileSnap.exists()) {
          await setDoc(profileRef, {
            userId: uid,
            displayName: fallbackName,
            handle: fallbackHandle,
            avatarUrl: fallbackAvatar,
            bio: 'أحب جمع أطرف المواقف الواقعية ومشاركتها مع الأصدقاء.',
            wilaya: 'الجزائر العاصمة',
            followersCount: 12,
            postsCount: 0,
            totalLikes: 0,
            updatedAt: serverTimestamp(),
          });
        }

        const uData = userSnap.exists() ? userSnap.data() : null;
        const pData = profileSnap.exists() ? profileSnap.data() : null;

        setSettings({
          displayName: String(pData?.displayName || uData?.displayName || fallbackName),
          handle: String(pData?.handle || fallbackHandle),
          bio: String(pData?.bio || 'أحب جمع أطرف المواقف الواقعية ومشاركتها مع الأصدقاء.'),
          wilaya: String(pData?.wilaya || 'الجزائر العاصمة'),
          avatarUrl: String(pData?.avatarUrl || uData?.avatarUrl || fallbackAvatar),
          isPrivate: Boolean(uData?.isPrivate ?? false),
          notificationsEnabled: Boolean(uData?.notificationsEnabled ?? true),
          showInteractionBar: Boolean(uData?.showInteractionBar ?? true),
        });

        // Load public posts from Firestore and merge with seed showcase
        const postsQ = query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          orderBy('createdAt', 'desc'),
          limit(30),
        );
        const postsSnap = await getDocs(postsQ);
        const remotePosts: PostItem[] = postsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.postId || d.id),
            authorId: String(data.authorId),
            authorName: String(data.authorName),
            authorHandle: String(data.authorHandle),
            authorAvatar: String(data.authorAvatar || ''),
            title: String(data.title),
            body: String(data.body),
            category: (data.category as PostItem['category']) || 'comedy',
            wilaya: String(data.wilaya || 'الجزائر العاصمة'),
            mediaType: (data.mediaType as PostItem['mediaType']) || 'none',
            mediaUrl: String(data.mediaUrl || ''),
            visibility: 'public',
            reactionsCount: Number(data.reactionsCount || 0),
            dislikesCount: Number(data.dislikesCount || 0),
            commentsCount: Number(data.commentsCount || 0),
            createdAtMs: timestampToMs(data.createdAt),
            periodTag: ['weekly', 'monthly', 'yearly'],
          };
        });

        if (remotePosts.length > 0) {
          setPosts((prev) => {
            const remoteIds = new Set(remotePosts.map((p) => p.id));
            return [...remotePosts, ...prev.filter((p) => !remoteIds.has(p.id))];
          });
        }

        // Load user's saved posts, follows, and reactions
        const [savedSnap, followsSnap, reactionsSnap, contactsSnap] =
          await Promise.all([
            getDocs(
              query(
                collection(db, 'users', uid, 'savedPosts'),
                where('userId', '==', uid),
                limit(50),
              ),
            ),
            getDocs(
              query(
                collection(db, 'users', uid, 'follows'),
                where('userId', '==', uid),
                limit(50),
              ),
            ),
            getDocs(
              query(
                collection(db, 'users', uid, 'reactions'),
                where('userId', '==', uid),
                limit(50),
              ),
            ),
            getDocs(
              query(
                collection(db, 'users', uid, 'contacts'),
                where('userId', '==', uid),
                limit(30),
              ),
            ),
          ]);

        if (!savedSnap.empty) {
          setSavedPostIds((prev) => {
            const next = new Set(prev);
            savedSnap.forEach((s) => next.add(s.id));
            return next;
          });
        }

        if (!followsSnap.empty) {
          setFollowedIds((prev) => {
            const next = new Set(prev);
            followsSnap.forEach((f) => next.add(f.id));
            return next;
          });
        }

        if (!reactionsSnap.empty) {
          const map: Record<string, ReactionKey> = {};
          reactionsSnap.forEach((r) => {
            const emoji = r.data().emoji as ReactionKey;
            if (emoji) map[r.id] = emoji;
          });
          setActiveReactions((prev) => ({ ...prev, ...map }));
        }

        if (!contactsSnap.empty) {
          const remoteContacts = contactsSnap.docs.map((c) => {
            const d = c.data();
            return {
              id: c.id,
              displayName: String(d.displayName),
              originalName: String(d.originalName),
              avatarUrl: String(d.avatarUrl || ''),
              statusText: String(d.statusText || 'متاح'),
              lastMessage: String(d.lastMessage || ''),
              lastTime: 'الآن',
              unreadCount: 0,
              isOnline: true,
            };
          });
          setContacts((prev) =>
            prev.map((c) => {
              const found = remoteContacts.find((rc) => rc.id === c.id);
              return found ? { ...c, ...found, lastTime: c.lastTime } : c;
            }),
          );
        }
      } catch (err) {
        // Keep app usable even if an optional initial sync hits network/rules
        console.error('Initial Firestore load warning:', err);
      }
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGooglePopup();
      notify('تم تسجيل الدخول بنجاح!');
    } catch {
      notify('تعذر تسجيل الدخول في الوقت الحالي.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setSettings(DEFAULT_SETTINGS);
      notify('تم تسجيل الخروج.');
    } catch {
      notify('تعذر تسجيل الخروج.');
    }
  };

  const currentAuthorId = firebaseUser?.uid || 'guest-local';

  const handleReact = async (postId: string, emoji: ReactionKey) => {
    const prev = activeReactions[postId];
    const removing = prev === emoji;
    const targetPost = posts.find((p) => p.id === postId);

    setActiveReactions((cur) => {
      const next = { ...cur };
      if (removing) {
        delete next[postId];
      } else {
        next[postId] = emoji;
      }
      return next;
    });

    const delta = removing ? -1 : prev ? 0 : 1;
    if (delta !== 0) {
      setPosts((cur) =>
        cur.map((p) =>
          p.id === postId
            ? { ...p, reactionsCount: Math.max(0, p.reactionsCount + delta) }
            : p,
        ),
      );
    }

    if (firebaseUser && targetPost && !targetPost.isSeed) {
      try {
        const reactRef = doc(db, 'users', firebaseUser.uid, 'reactions', postId);
        if (removing) {
          await deleteDoc(reactRef);
        } else {
          await setDoc(reactRef, {
            postId,
            userId: firebaseUser.uid,
            emoji,
            updatedAt: serverTimestamp(),
          });
        }
        if (delta !== 0) {
          await updateDoc(doc(db, 'posts', postId), {
            reactionsCount: increment(delta),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/reactions/${postId}`);
      }
    }
  };

  const handleDislike = async (postId: string, reason: string) => {
    const alreadyDisliked = Boolean(dislikedPostIds[postId]);
    const targetPost = posts.find((p) => p.id === postId);

    setDislikedPostIds((cur) => ({
      ...cur,
      [postId]: reason || 'بدون سبب محدد',
    }));

    if (!alreadyDisliked) {
      setPosts((cur) =>
        cur.map((p) =>
          p.id === postId ? { ...p, dislikesCount: p.dislikesCount + 1 } : p,
        ),
      );
    }

    notify('تم تسجيل ملاحظتك لتحسين تجربتك.');

    if (firebaseUser && targetPost && !targetPost.isSeed) {
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'dislikes', postId), {
          postId,
          userId: firebaseUser.uid,
          reason: reason.slice(0, 200),
          createdAt: serverTimestamp(),
        });
        if (!alreadyDisliked) {
          await updateDoc(doc(db, 'posts', postId), {
            dislikesCount: increment(1),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/dislikes/${postId}`);
      }
    }
  };

  const handleToggleSave = async (postId: string) => {
    const currentlySaved = savedPostIds.has(postId);
    setSavedPostIds((cur) => {
      const next = new Set(cur);
      if (currentlySaved) next.delete(postId);
      else next.add(postId);
      return next;
    });
    notify(currentlySaved ? 'تمت إزالة المنشور من المحفوظات.' : 'تم حفظ المنشور في حسابك.');

    if (firebaseUser) {
      try {
        const ref = doc(db, 'users', firebaseUser.uid, 'savedPosts', postId);
        if (currentlySaved) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, {
            postId,
            userId: firebaseUser.uid,
            savedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/savedPosts/${postId}`);
      }
    }
  };

  const handleToggleFollow = async (creatorId: string) => {
    const isFollowed = followedIds.has(creatorId);
    setFollowedIds((cur) => {
      const next = new Set(cur);
      if (isFollowed) next.delete(creatorId);
      else next.add(creatorId);
      return next;
    });
    notify(isFollowed ? 'تم إلغاء المتابعة.' : 'أصبحت تتابع صانع المحتوى.');

    if (firebaseUser) {
      try {
        const ref = doc(db, 'users', firebaseUser.uid, 'follows', creatorId);
        if (isFollowed) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, {
            creatorId,
            userId: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/follows/${creatorId}`);
      }
    }
  };

  const handleReportPost = async (postId: string, reason: string, details: string) => {
    notify('تم إرسال البلاغ بنجاح، شكراً لمساهمتك في أمان المجتمع.');
    if (firebaseUser) {
      const reportId = generateSafeId('rep');
      try {
        await setDoc(doc(db, 'reports', reportId), {
          reportId,
          postId,
          reporterId: firebaseUser.uid,
          reason: reason.slice(0, 120),
          details: details.slice(0, 600),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
      }
    }
  };

  const handleAddComment = async (payload: {
    postId: string;
    type: CommentItem['type'];
    text?: string;
    mediaUrl?: string;
    gifId?: string;
    voiceDuration?: number;
  }) => {
    const commentId = generateSafeId('cmt');
    const newComment: CommentItem = {
      id: commentId,
      postId: payload.postId,
      authorId: currentAuthorId,
      authorName: settings.displayName,
      authorAvatar: settings.avatarUrl,
      type: payload.type,
      text: payload.text,
      mediaUrl: payload.mediaUrl,
      gifId: payload.gifId,
      voiceDuration: payload.voiceDuration,
      createdAtMs: Date.now(),
    };

    setCommentsByPost((cur) => ({
      ...cur,
      [payload.postId]: [...(cur[payload.postId] || []), newComment],
    }));

    setPosts((cur) =>
      cur.map((p) =>
        p.id === payload.postId
          ? { ...p, commentsCount: p.commentsCount + 1 }
          : p,
      ),
    );

    const targetPost = posts.find((p) => p.id === payload.postId);
    if (firebaseUser && targetPost && !targetPost.isSeed) {
      try {
        const cleanMedia =
          payload.mediaUrl && !payload.mediaUrl.startsWith('blob:')
            ? payload.mediaUrl.slice(0, 250000)
            : '';
        await setDoc(
          doc(db, 'posts', payload.postId, 'comments', commentId),
          {
            commentId,
            postId: payload.postId,
            authorId: firebaseUser.uid,
            authorName: settings.displayName.slice(0, 80),
            authorAvatar: settings.avatarUrl.slice(0, 200000),
            type: payload.type,
            text: (payload.text || '').slice(0, 800),
            mediaUrl: cleanMedia,
            gifId: (payload.gifId || '').slice(0, 64),
            voiceDuration: payload.voiceDuration || 0,
            visibility: 'public',
            createdAt: serverTimestamp(),
          },
        );
        await updateDoc(doc(db, 'posts', payload.postId), {
          commentsCount: increment(1),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `posts/${payload.postId}/comments/${commentId}`,
        );
      }
    }
  };

  const handlePublishPost = async (post: PostItem) => {
    setPosts((cur) => [post, ...cur]);
    setActiveTab('feed');
    notify('تم نشر موقفك المضحك في الرئيسية!');

    if (firebaseUser) {
      try {
        const safeMediaUrl =
          post.mediaUrl && !post.mediaUrl.startsWith('blob:')
            ? post.mediaUrl.slice(0, 340000)
            : '';
        await setDoc(doc(db, 'posts', post.id), {
          postId: post.id,
          authorId: firebaseUser.uid,
          authorName: post.authorName.slice(0, 80),
          authorHandle: post.authorHandle.slice(0, 60),
          authorAvatar: post.authorAvatar.slice(0, 200000),
          title: post.title.slice(0, 140),
          body: post.body.slice(0, 1800),
          category: post.category,
          wilaya: post.wilaya.slice(0, 60),
          mediaType: safeMediaUrl ? post.mediaType : 'none',
          mediaUrl: safeMediaUrl,
          visibility: 'public',
          reactionsCount: 0,
          dislikesCount: 0,
          commentsCount: 0,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'publicProfiles', firebaseUser.uid), {
          postsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `posts/${post.id}`);
      }
    }
  };

  const ensureContactDoc = async (contact: ContactItem) => {
    if (!firebaseUser) return;
    const ref = doc(db, 'users', firebaseUser.uid, 'contacts', contact.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        contactId: contact.id,
        userId: firebaseUser.uid,
        displayName: contact.displayName.slice(0, 80),
        originalName: contact.originalName.slice(0, 80),
        avatarUrl: contact.avatarUrl.slice(0, 200000),
        statusText: contact.statusText.slice(0, 120),
        lastMessage: contact.lastMessage.slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    }
  };

  const handleRenameContact = async (contactId: string, newName: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    setContacts((cur) =>
      cur.map((c) => (c.id === contactId ? { ...c, displayName: newName } : c)),
    );
    notify('تم تحديث اسم جهة الاتصال.');

    if (firebaseUser && contact) {
      try {
        await ensureContactDoc(contact);
        await updateDoc(
          doc(db, 'users', firebaseUser.uid, 'contacts', contactId),
          {
            displayName: newName.slice(0, 80),
            updatedAt: serverTimestamp(),
          },
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${firebaseUser.uid}/contacts/${contactId}`,
        );
      }
    }
  };

  const handleSendMessage = async (payload: {
    contactId: string;
    type: ChatMessageItem['type'];
    text?: string;
    mediaUrl?: string;
    voiceDuration?: number;
  }) => {
    const msgId = generateSafeId('msg');
    const timeLabel = formatClockArabic();
    const preview =
      payload.type === 'image'
        ? 'صورة'
        : payload.type === 'voice'
          ? payload.text || 'تسجيل صوتي'
          : payload.text || '';

    const msg: ChatMessageItem = {
      id: msgId,
      contactId: payload.contactId,
      sender: 'me',
      type: payload.type,
      text: payload.text,
      mediaUrl: payload.mediaUrl,
      voiceDuration: payload.voiceDuration,
      createdAtMs: Date.now(),
      timeLabel,
    };

    setMessagesByContact((cur) => ({
      ...cur,
      [payload.contactId]: [...(cur[payload.contactId] || []), msg],
    }));

    setContacts((cur) =>
      cur.map((c) =>
        c.id === payload.contactId
          ? { ...c, lastMessage: preview, lastTime: timeLabel, unreadCount: 0 }
          : c,
      ),
    );

    const contact = contacts.find((c) => c.id === payload.contactId);
    if (firebaseUser && contact) {
      try {
        await ensureContactDoc(contact);
        await setDoc(
          doc(
            db,
            'users',
            firebaseUser.uid,
            'contacts',
            payload.contactId,
            'messages',
            msgId,
          ),
          {
            messageId: msgId,
            contactId: payload.contactId,
            userId: firebaseUser.uid,
            sender: 'me',
            type: payload.type,
            text: (payload.text || '').slice(0, 1000),
            mediaUrl:
              payload.mediaUrl && !payload.mediaUrl.startsWith('blob:')
                ? payload.mediaUrl.slice(0, 250000)
                : '',
            voiceDuration: payload.voiceDuration || 0,
            createdAt: serverTimestamp(),
          },
        );
        await updateDoc(
          doc(db, 'users', firebaseUser.uid, 'contacts', payload.contactId),
          {
            lastMessage: preview.slice(0, 200),
            updatedAt: serverTimestamp(),
          },
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `users/${firebaseUser.uid}/contacts/${payload.contactId}/messages/${msgId}`,
        );
      }
    }
  };

  const handleShareToContact = (contactId: string, post: PostItem) => {
    handleSendMessage({
      contactId,
      type: 'text',
      text: `شاهد هذا الموقف المضحك: "${post.title}"`,
    });
    setSelectedContactId(contactId);
    setActiveTab('messages');
    notify('تم إرسال الموقف إلى المحادثة.');
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: next.displayName.slice(0, 80),
          avatarUrl: next.avatarUrl.slice(0, 200000),
          isPrivate: next.isPrivate,
          notificationsEnabled: next.notificationsEnabled,
          showInteractionBar: next.showInteractionBar,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'publicProfiles', firebaseUser.uid), {
          displayName: next.displayName.slice(0, 80),
          avatarUrl: next.avatarUrl.slice(0, 200000),
          bio: next.bio.slice(0, 280),
          wilaya: next.wilaya.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const handleMessageFriend = (friend: FriendItem) => {
    const existing = contacts.find((c) => c.originalName === friend.name);
    if (existing) {
      setSelectedContactId(existing.id);
    } else {
      const newContact: ContactItem = {
        id: `contact-${friend.id}`,
        displayName: friend.name,
        originalName: friend.name,
        avatarUrl: friend.avatarUrl,
        statusText: `من ${friend.wilaya}`,
        lastMessage: 'ابدأ المحادثة الآن',
        lastTime: 'الآن',
        unreadCount: 0,
        isOnline: true,
      };
      setContacts((cur) => [newContact, ...cur]);
      setSelectedContactId(newContact.id);
    }
    setActiveTab('messages');
  };

  const myPosts = useMemo(
    () => posts.filter((p) => p.authorId === currentAuthorId),
    [posts, currentAuthorId],
  );
  const savedPosts = useMemo(
    () => posts.filter((p) => savedPostIds.has(p.id)),
    [posts, savedPostIds],
  );
  const totalUserLikes = useMemo(
    () => myPosts.reduce((sum, p) => sum + p.reactionsCount, 0),
    [myPosts],
  );
  const trendingTopThree = useMemo(
    () => [...posts].sort((a, b) => b.reactionsCount - a.reactionsCount).slice(0, 3),
    [posts],
  );

  const unreadTotal = contacts.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#131B16] flex flex-col">
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Compact Mobile/Tablet Top Bar (<= 56px height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E3E7E4] px-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className="flex items-center gap-2.5 shrink-0"
          aria-label="العودة إلى الرئيسية"
        >
          <AbstractLogoIcon className="w-8 h-8" />
          <span className="font-display text-2xl leading-none text-[#006B38]">
            ضحكني <span className="text-[#CF1435]" dir="ltr">DZ</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#5A655F] hover:bg-[#F6F7F5] transition-colors"
            aria-label="دليل الاستخدام"
            title="دليل الاستخدام"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          {authReady && !firebaseUser ? (
            <button
              type="button"
              onClick={handleSignIn}
              className="h-9 px-3 rounded-xl bg-[#006B38] text-white text-xs font-heading font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>دخول</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="rounded-full"
              aria-label="الملف الشخصي"
            >
              <Avatar name={settings.displayName} src={settings.avatarUrl} size="sm" />
            </button>
          )}
        </div>
      </header>

      {/* Responsive Desktop 3-Column RTL Workspace + Fluid Mobile Single Column */}
      <div className="flex-1 w-full max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-[240px_1fr_290px] gap-0 lg:gap-6">
        {/* Right Rail (Desktop Navigation) */}
        <aside className="hidden lg:flex flex-col sticky top-0 h-screen py-6 px-4 border-l border-[#E3E7E4]/70">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="flex items-center gap-3 px-2 mb-8 text-right"
          >
            <AbstractLogoIcon className="w-10 h-10 shrink-0" />
            <span className="font-display text-3xl leading-none text-[#006B38] whitespace-nowrap">
              ضحكني <span className="text-[#CF1435]" dir="ltr">DZ</span>
            </span>
          </button>

          <nav className="space-y-1.5 flex-1" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full h-12 px-4 rounded-2xl flex items-center justify-between text-sm font-heading font-bold transition-colors ${
                    active
                      ? 'bg-[#E8F3EC] text-[#006B38]'
                      : 'text-[#5A655F] hover:bg-white hover:text-[#131B16]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                    <span>{item.label}</span>
                  </span>
                  {item.key === 'messages' && unreadTotal > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#CF1435] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {unreadTotal}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 pt-4 border-t border-[#E3E7E4]">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="w-full h-11 px-4 rounded-2xl flex items-center gap-2.5 text-xs font-heading font-bold text-[#5A655F] hover:bg-white hover:text-[#131B16] transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>دليل الاستخدام</span>
            </button>

            {authReady && !firebaseUser ? (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full h-11 px-4 rounded-2xl bg-[#006B38] text-white text-xs font-heading font-bold flex items-center justify-center gap-2 hover:bg-[#004F29] transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>تسجيل الدخول بـ Google</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="w-full p-2 rounded-2xl hover:bg-white flex items-center gap-2.5 text-right transition-colors"
              >
                <Avatar name={settings.displayName} src={settings.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="font-heading text-xs font-bold text-[#131B16] truncate">
                    {settings.displayName}
                  </p>
                  <p className="text-[11px] text-[#5A655F] truncate" dir="ltr">
                    {settings.handle}
                  </p>
                </div>
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 py-2 lg:py-5">
          {activeTab === 'feed' && (
            <FeedView
              posts={posts}
              showInteractionBar={settings.showInteractionBar}
              onToggleInteractionBar={() =>
                handleUpdateSettings({
                  showInteractionBar: !settings.showInteractionBar,
                })
              }
              activeReactions={activeReactions}
              savedPostIds={savedPostIds}
              followedIds={followedIds}
              dislikedPostIds={dislikedPostIds}
              contacts={contacts}
              onReact={handleReact}
              onDislike={handleDislike}
              onToggleSave={handleToggleSave}
              onToggleFollow={handleToggleFollow}
              onOpenComments={(post) => setCommentPost(post)}
              onReportPost={handleReportPost}
              onShareToContact={handleShareToContact}
              onNotify={notify}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesView
              contacts={contacts}
              messagesByContact={messagesByContact}
              selectedContactId={selectedContactId}
              onSelectContact={(id) => {
                setSelectedContactId(id);
                if (id) {
                  setContacts((cur) =>
                    cur.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)),
                  );
                }
              }}
              onRenameContact={handleRenameContact}
              onSendMessage={handleSendMessage}
            />
          )}

          {activeTab === 'create' && (
            <CreateStudioView
              authorId={currentAuthorId}
              authorName={settings.displayName}
              authorHandle={settings.handle}
              authorAvatar={settings.avatarUrl}
              onPublish={handlePublishPost}
              onNotify={notify}
            />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardView
              posts={posts}
              onOpenPost={(post) => setDetailPost(post)}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              isAuthenticated={Boolean(firebaseUser)}
              userEmail={firebaseUser?.email}
              settings={settings}
              myPosts={myPosts}
              savedPosts={savedPosts}
              friends={SEED_FRIENDS}
              followersCount={128 + followedIds.size * 3}
              totalLikes={totalUserLikes}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onUpdateSettings={handleUpdateSettings}
              onOpenPost={(post) => setDetailPost(post)}
              onMessageFriend={handleMessageFriend}
            />
          )}
        </main>

        {/* Left Rail (Desktop Trending Top 3 Snapshot) */}
        <aside className="hidden lg:block sticky top-0 h-screen py-6 pl-4">
          <div className="bg-white rounded-3xl border border-[#E3E7E4] p-5 shadow-[0_6px_24px_rgba(19,27,22,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-sm font-bold text-[#131B16]">
                الأكثر إضحاكاً هذا الأسبوع
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                className="text-xs font-heading font-bold text-[#006B38] hover:underline whitespace-nowrap"
              >
                عرض الكل
              </button>
            </div>

            <div className="space-y-3.5">
              {trendingTopThree.map((post, idx) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setDetailPost(post)}
                  className="w-full text-right flex items-start gap-3 group"
                >
                  <span
                    className={`font-display text-2xl leading-none w-5 text-center shrink-0 tabular-nums ${
                      idx === 0
                        ? 'text-sky-500'
                        : idx === 1
                          ? 'text-amber-500'
                          : 'text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-xs font-bold text-[#131B16] line-clamp-2 leading-snug group-hover:text-[#006B38] transition-colors">
                      {post.title}
                    </p>
                    <p className="text-[11px] text-[#5A655F] mt-1 tabular-nums">
                      {CATEGORY_LABELS[post.category]} · {formatCompactNumber(post.reactionsCount)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {!firebaseUser && authReady && (
            <div className="mt-4 bg-[#E8F3EC] rounded-3xl p-5 border border-[#006B38]/15">
              <h3 className="font-heading text-sm font-bold text-[#004F29]">
                احفظ لحظاتك المضحكة
              </h3>
              <p className="text-xs text-[#2B352F] mt-1.5 leading-relaxed">
                سجّل الدخول بـ Google لحفظ منشوراتك وتفاعلاتك ومحادثاتك عبر جميع أجهزتك.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="mt-3.5 w-full h-10 rounded-xl bg-[#006B38] text-white text-xs font-heading font-bold hover:bg-[#004F29] transition-colors"
              >
                دخول سريع بـ Google
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Fixed Bottom Navigation Bar (5 Tabs, Mobile/Tablet) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E3E7E4] pb-safe"
        aria-label="شريط التنقل السفلي"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`relative flex flex-col items-center justify-center min-h-[48px] gap-1 transition-colors ${
                  active ? 'text-[#006B38]' : 'text-[#5A655F]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="relative">
                  <Icon
                    className="w-[22px] h-[22px]"
                    strokeWidth={active ? 2.4 : 1.9}
                  />
                  {item.key === 'messages' && unreadTotal > 0 && (
                    <span className="absolute -top-1 -left-1.5 w-4 h-4 rounded-full bg-[#CF1435] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadTotal}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-heading font-bold whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Sheets */}
      <QuickGuideModal open={showGuide} onClose={() => setShowGuide(false)} />

      <CommentSheet
        post={commentPost}
        comments={commentPost ? commentsByPost[commentPost.id] || [] : []}
        onClose={() => setCommentPost(null)}
        onAddComment={handleAddComment}
      />

      {detailPost && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          onClick={() => setDetailPost(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[88vh] flex flex-col animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E3E7E4]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={detailPost.authorName} size="sm" />
                <div className="min-w-0">
                  <p className="font-heading text-sm font-bold text-[#131B16] truncate">
                    {detailPost.authorName}
                  </p>
                  <p className="text-xs text-[#5A655F]">
                    {CATEGORY_LABELS[detailPost.category]} · {detailPost.wilaya}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailPost(null)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F6F7F5]"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 space-y-3">
              <h2 className="font-heading text-lg font-bold text-[#131B16]">
                {detailPost.title}
              </h2>
              <p className="text-sm text-[#2B352F] leading-relaxed">
                {detailPost.body}
              </p>
              {detailPost.mediaUrl && detailPost.mediaType === 'image' && (
                <img
                  src={detailPost.mediaUrl}
                  alt={detailPost.title}
                  referrerPolicy="no-referrer"
                  className="w-full rounded-2xl object-cover max-h-96"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  const target = detailPost;
                  setDetailPost(null);
                  setCommentPost(target);
                }}
                className="w-full h-11 rounded-2xl bg-[#006B38] text-white font-heading text-sm font-bold hover:bg-[#004F29] transition-colors"
              >
                عرض التعليقات والمشاركة ({detailPost.commentsCount})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#131B16] text-white text-xs font-heading font-bold shadow-xl whitespace-nowrap animate-sheet-up"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
