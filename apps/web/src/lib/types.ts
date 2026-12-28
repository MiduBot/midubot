export interface ImageRecord {
  id: number;
  name: string;
  url: string;
  width: number | null;
  height: number | null;
  hash: string;
  phash: string | null;
  ahash: string | null;
  colorSig: string | null;
  createdAt: string | null;
}

export interface ActionItem {
  id: number;
  actionType: string;
  executorId: string | null;
  targetUserId: string;
  reason: string | null;
  detail: string | null;
  createdAt: string | null;
}

export interface NoteItem {
  id: number;
  targetUserId: string;
  authorId: string;
  content: string;
  createdAt: string | null;
}

export interface CaseItem {
  id: number;
  source: "ai-mod" | "job-guard";
  label: string;
  confidence: number;
  reason: string | null;
  content: string;
  actionTaken: string | null;
  deleted: boolean | null;
  platform: number | null;
  timeoutUntilMs: number | null;
  authorId: string;
  channelId: string;
  messageId: string;
  resolved: boolean;
  resolvedBy: string | null;
  resolvedAction: string | null;
  resolvedAt: string | null;
  feedbackAction: string | null;
  promptPending: boolean;
  promptError: string | null;
  createdAt: string | null;
}
