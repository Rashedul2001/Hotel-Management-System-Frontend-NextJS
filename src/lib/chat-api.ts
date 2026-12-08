import { apiFetch } from "@/lib/api";
import { getErrorMessage } from "@/lib/admin-rooms-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface ChatLinkSuggestion {
  label: string;
  href: string;
  kind?: string;
}

export interface ChatActionDetailItem {
  label: string;
  value: string;
}

export interface ChatPendingAction {
  id: string;
  toolName: string;
  actionTitle: string;
  impactSummary: string;
  details: ChatActionDetailItem[];
  isDestructive: boolean;
  status: "Pending" | "Executed" | "Cancelled" | "Expired" | "Failed";
  expiresAt: string;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolsUsed?: string[];
  links?: ChatLinkSuggestion[];
  quickSuggestions?: string[];
  pendingAction?: ChatPendingAction | null;
}

export interface ChatConversationSummary {
  id: string;
  title: string;
  roleContext: string;
  updatedAt: string;
  messageCount: number;
  lastMessagePreview?: string | null;
}

export interface ChatConversationDetail {
  id: string;
  title: string;
  roleContext: string;
  updatedAt: string;
  messages: ChatMessageItem[];
  activePendingAction?: ChatPendingAction | null;
}

export interface ChatCapabilities {
  isAuthenticated: boolean;
  displayName: string;
  roleLabel: string;
  departmentScope?: string | null;
  scopeSummary: string;
  starterPrompts: string[];
  availableCapabilities: string[];
}

export interface ChatTurnResponse {
  conversationId: string;
  conversationTitle: string;
  userMessage: ChatMessageItem;
  assistantMessage: ChatMessageItem;
  activePendingAction?: ChatPendingAction | null;
}

export async function getChatCapabilities(): Promise<ChatCapabilities> {
  const res = await apiFetch("/api/chat/capabilities", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to load assistant capabilities."));
  }
  return (await res.json()) as ChatCapabilities;
}

export async function getChatConversations(): Promise<ChatConversationSummary[]> {
  const res = await apiFetch("/api/chat/conversations", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to load chat history."));
  }
  return (await res.json()) as ChatConversationSummary[];
}

export async function getChatConversation(id: string): Promise<ChatConversationDetail> {
  const res = await apiFetch(`/api/chat/conversations/${id}`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to load conversation."));
  }
  return (await res.json()) as ChatConversationDetail;
}

export async function deleteChatConversation(id: string): Promise<void> {
  const res = await apiFetch(`/api/chat/conversations/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to delete conversation."));
  }
}

export async function deleteAllChatConversations(): Promise<void> {
  const res = await apiFetch("/api/chat/conversations", {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to clear chat history."));
  }
}

export async function confirmChatAction(
  conversationId: string,
  pendingActionId: string,
  confirm: boolean
): Promise<ChatTurnResponse> {
  const res = await apiFetch("/api/chat/confirm", {
    method: "POST",
    body: JSON.stringify({ conversationId, pendingActionId, confirm }),
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to process confirmation."));
  }
  return (await res.json()) as ChatTurnResponse;
}

export interface StreamCallbacks {
  onStatus?: (text: string) => void;
  onDelta?: (chunk: string) => void;
  onComplete?: (result: ChatTurnResponse) => void;
  onError?: (message: string) => void;
}

export async function streamChatMessage(
  payload: { conversationId?: string | null; message: string },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  const res = await fetch(`${API_URL}/api/chat/stream`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(await getErrorMessage(res, "Unable to reach Velora AI Assistant."));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split("\n");
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return;
    const rawJson = dataLines.join("\n");

    try {
      const parsed = JSON.parse(rawJson);
      if (eventName === "status") {
        callbacks.onStatus?.(parsed.text ?? "");
      } else if (eventName === "delta") {
        callbacks.onDelta?.(parsed.text ?? "");
      } else if (eventName === "complete") {
        callbacks.onComplete?.(parsed as ChatTurnResponse);
      } else if (eventName === "error") {
        callbacks.onError?.(parsed.message ?? "Assistant error occurred.");
      }
    } catch {
      // Ignore partial malformed SSE chunks
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let splitIdx: number;
    while ((splitIdx = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, splitIdx).trim();
      buffer = buffer.slice(splitIdx + 2);
      if (block) processBlock(block);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer.trim());
  }
}
