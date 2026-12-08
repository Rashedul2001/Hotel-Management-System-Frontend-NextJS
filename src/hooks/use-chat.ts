"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/providers/AuthContext";
import {
  confirmChatAction,
  deleteAllChatConversations,
  deleteChatConversation,
  getChatCapabilities,
  getChatConversation,
  getChatConversations,
  streamChatMessage,
  type ChatCapabilities,
  type ChatConversationSummary,
  type ChatMessageItem,
  type ChatPendingAction,
} from "@/lib/chat-api";
import { errorToast, successToast } from "@/components/ui/toast";

function getStorageKey(userId?: string | null) {
  return `velora_active_chat_id_${userId || "visitor"}`;
}

export function useHotelChat() {
  const { user, isLoading: authLoading } = useAuth();
  const [capabilities, setCapabilities] = useState<ChatCapabilities | null>(null);
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [activePendingAction, setActivePendingAction] = useState<ChatPendingAction | null>(null);

  const [loadingInit, setLoadingInit] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const userId = user?.id ?? null;
  const userKey = userId ? `${userId}:${(user?.roles ?? []).join(",")}` : "visitor";

  const refreshHistory = useCallback(async () => {
    try {
      const list = await getChatConversations();
      setConversations(list);
      return list;
    } catch {
      setConversations([]);
      return [];
    }
  }, []);

  // Re-initialize capabilities and history cleanly whenever auth session/role changes
  useEffect(() => {
    if (authLoading) return;

    let active = true;
    abortRef.current?.abort();

    const init = async () => {
      setLoadingInit(true);
      setMessages([]);
      setActivePendingAction(null);
      setActiveConversationId(null);

      try {
        const [caps, history] = await Promise.all([
          getChatCapabilities(),
          getChatConversations(),
        ]);
        if (!active) return;

        setCapabilities(caps);
        setConversations(history);

        const savedId =
          typeof window !== "undefined"
            ? window.localStorage.getItem(getStorageKey(userId))
            : null;

        if (savedId && history.some((c) => c.id === savedId)) {
          try {
            const detail = await getChatConversation(savedId);
            if (!active) return;
            setActiveConversationId(detail.id);
            setMessages(detail.messages);
            setActivePendingAction(detail.activePendingAction ?? null);
          } catch {
            window.localStorage.removeItem(getStorageKey(userId));
          }
        }
      } catch {
        // Keep silent fallback if backend offline
      } finally {
        if (active) setLoadingInit(false);
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, [authLoading, userKey, userId]);

  const selectConversation = useCallback(
    async (conversationId: string) => {
      try {
        setLoadingInit(true);
        const detail = await getChatConversation(conversationId);
        setActiveConversationId(detail.id);
        setMessages(detail.messages);
        setActivePendingAction(detail.activePendingAction ?? null);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(getStorageKey(userId), detail.id);
        }
      } catch (err: unknown) {
        errorToast("Unable to Load Chat", err instanceof Error ? err.message : "Could not load conversation.");
      } finally {
        setLoadingInit(false);
      }
    },
    [userId]
  );

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStatusText(null);
    setActiveConversationId(null);
    setMessages([]);
    setActivePendingAction(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getStorageKey(userId));
    }
  }, [userId]);

  const removeConversation = useCallback(
    async (id: string) => {
      try {
        await deleteChatConversation(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          startNewChat();
        }
        successToast("Chat Deleted", "Previous conversation removed.");
      } catch (err: unknown) {
        errorToast("Delete Failed", err instanceof Error ? err.message : "Could not delete chat.");
      }
    },
    [activeConversationId, startNewChat]
  );

  const clearAllHistory = useCallback(async () => {
    try {
      await deleteAllChatConversations();
      setConversations([]);
      startNewChat();
      successToast("History Cleared", "All previous conversations were deleted.");
    } catch (err: unknown) {
      errorToast("Clear Failed", err instanceof Error ? err.message : "Could not clear chat history.");
    }
  }, [startNewChat]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isStreaming || isConfirmingAction) return;

      const tempUserId = `temp-user-${Date.now()}`;
      const tempAssistantId = `temp-assistant-${Date.now()}`;
      const nowIso = new Date().toISOString();

      setMessages((prev) => [
        ...prev,
        { id: tempUserId, role: "user", content: text, createdAt: nowIso },
        { id: tempAssistantId, role: "assistant", content: "", createdAt: nowIso },
      ]);

      setIsStreaming(true);
      setStatusText("Understanding your request...");

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let streamedText = "";

        await streamChatMessage(
          { conversationId: activeConversationId, message: text },
          {
            onStatus: (status) => setStatusText(status),
            onDelta: (chunk) => {
              setStatusText(null);
              streamedText += chunk;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId ? { ...m, content: streamedText } : m
                )
              );
            },
            onComplete: (result) => {
              setActiveConversationId(result.conversationId);
              if (typeof window !== "undefined") {
                window.localStorage.setItem(getStorageKey(userId), result.conversationId);
              }

              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id === tempUserId) return result.userMessage;
                  if (m.id === tempAssistantId) return result.assistantMessage;
                  if (
                    m.pendingAction &&
                    m.pendingAction.status === "Pending" &&
                    (!result.activePendingAction || m.pendingAction.id !== result.activePendingAction.id)
                  ) {
                    return {
                      ...m,
                      pendingAction: {
                        ...m.pendingAction,
                        status:
                          result.assistantMessage.pendingAction?.id === m.pendingAction.id
                            ? result.assistantMessage.pendingAction.status
                            : "Cancelled",
                      },
                    };
                  }
                  return m;
                })
              );

              setActivePendingAction(result.activePendingAction ?? null);
              void refreshHistory();
            },
            onError: (message) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? { ...m, content: `I encountered an error: ${message}` }
                    : m
                )
              );
            },
          },
          controller.signal
        );
      } catch (err: unknown) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          const msg = err instanceof Error ? err.message : "Failed to send message.";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId ? { ...m, content: `Unable to respond: ${msg}` } : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
        setStatusText(null);
      }
    },
    [activeConversationId, isConfirmingAction, isStreaming, refreshHistory, userId]
  );

  const resolvePendingAction = useCallback(
    async (pendingActionId: string, confirm: boolean) => {
      if (!activeConversationId || isConfirmingAction || isStreaming) return;

      try {
        setIsConfirmingAction(true);
        const result = await confirmChatAction(activeConversationId, pendingActionId, confirm);

        setMessages((prev) => {
          const updated = prev.map((m) =>
            m.pendingAction?.id === pendingActionId
              ? {
                  ...m,
                  pendingAction: {
                    ...m.pendingAction,
                    status: result.assistantMessage.pendingAction?.status ?? (confirm ? "Executed" : "Cancelled"),
                  },
                }
              : m
          );
          return [...updated, result.userMessage, result.assistantMessage];
        });

        setActivePendingAction(null);
        void refreshHistory();
      } catch (err: unknown) {
        errorToast(
          "Action Failed",
          err instanceof Error ? err.message : "Could not process confirmation."
        );
      } finally {
        setIsConfirmingAction(false);
      }
    },
    [activeConversationId, isConfirmingAction, isStreaming, refreshHistory]
  );

  return {
    capabilities,
    conversations,
    activeConversationId,
    messages,
    activePendingAction,
    loadingInit,
    isStreaming,
    statusText,
    isConfirmingAction,
    selectConversation,
    startNewChat,
    removeConversation,
    clearAllHistory,
    sendMessage,
    resolvePendingAction,
  };
}
