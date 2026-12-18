import { palette } from '../../theme/palette';

/** Tipe data & warna untuk layar Chat (dipisah dari ChatScreen.tsx). */
export interface ChatUser {
  id: string;
  username: string;
  fullName?: string;
  role: string;
  isTechnician?: boolean;
  avatar?: string | null;
}

export interface ChatMessageReply {
  id: string;
  content: string;
  imageUrl?: string | null;
  senderId: string;
  sender?: ChatUser;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
  imageUrl?: string | null;
  replyToId?: string | null;
  replyTo?: ChatMessageReply | null;
  createdAt: string;
  sender?: ChatUser;
}

export interface ChatRoom {
  id: string;
  name: string;
  isGroup: boolean;
  isPinned: boolean;
  avatar?: string | null;
  otherUser?: ChatUser | null;
  otherLastReadAt?: string | null;
  memberCount: number;
  members?: ChatUser[];
  unreadCount: number;
  updatedAt?: string;
  lastMessage?: {
    id?: string;
    content: string;
    imageUrl?: string | null;
    createdAt: string;
    sender?: ChatUser;
  } | null;
}


export const SENDER_NAME_COLORS = [
  palette.success600,
  palette.brand500,
  palette.warning500,
  palette.brand500,
  palette.brand500,
  palette.danger500,
  palette.success500,
];

export const AVATAR_BG_COLORS = [
  palette.success600,
  palette.brand600,
  palette.brand600,
  palette.brand600,
  palette.warning600,
  palette.accent600,
  palette.brand700,
];

export function hashColor(seed: string, palette: string[]) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(h) % palette.length];
}
