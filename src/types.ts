export type AppTab = 'feed' | 'messages' | 'create' | 'leaderboard' | 'profile';

export type PostCategory = 'comedy' | 'sports' | 'drama' | 'useful';

export type ReactionKey = 'laugh' | 'love' | 'wow' | 'applause' | 'rofl';

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'yearly';

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  title: string;
  body: string;
  category: PostCategory;
  wilaya: string;
  mediaType: 'image' | 'video' | 'none';
  mediaUrl: string;
  visibility: 'public' | 'private';
  reactionsCount: number;
  dislikesCount: number;
  commentsCount: number;
  createdAtMs: number;
  isSeed?: boolean;
  periodTag?: LeaderboardPeriod[];
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  type: 'text' | 'gif' | 'image' | 'video' | 'voice';
  text?: string;
  mediaUrl?: string;
  gifId?: string;
  voiceDuration?: number;
  createdAtMs: number;
}

export interface ContactItem {
  id: string;
  displayName: string;
  originalName: string;
  avatarUrl: string;
  statusText: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  isOnline: boolean;
}

export interface ChatMessageItem {
  id: string;
  contactId: string;
  sender: 'me' | 'them';
  type: 'text' | 'image' | 'voice';
  text?: string;
  mediaUrl?: string;
  voiceDuration?: number;
  createdAtMs: number;
  timeLabel: string;
}

export interface UserSettings {
  displayName: string;
  handle: string;
  bio: string;
  wilaya: string;
  avatarUrl: string;
  isPrivate: boolean;
  notificationsEnabled: boolean;
  showInteractionBar: boolean;
}

export interface FriendItem {
  id: string;
  name: string;
  handle: string;
  wilaya: string;
  avatarUrl: string;
  mutualCount: number;
}

export interface AIOrganizedStory {
  title: string;
  body: string;
  category: PostCategory;
  punchline: string;
  imagePrompt: string;
}
