"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Expand,
  History,
  Info,
  Loader2,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChatMarkdown } from "@/components/chatbot/chat-markdown";
import { useHotelChat } from "@/hooks/use-chat";
import type { ChatPendingAction } from "@/lib/chat-api";
import { cn } from "@/lib/utils";

function formatShortTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function HotelChatbotWidget() {
  const pathname = usePathname();
  const isPmsRoute = pathname?.startsWith("/pms") ?? false;

  const {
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
  } = useHotelChat();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showScopeInfo, setShowScopeInfo] = useState(false);
  const [input, setInput] = useState("");
  const [modalAction, setModalAction] = useState<ChatPendingAction | null>(null);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [deleteChatTarget, setDeleteChatTarget] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen && !showHistory) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, showHistory, messages.length, statusText]);

  useEffect(() => {
    if (isOpen && !showHistory) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(t);
    }
  }, [isOpen, showHistory]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming || isConfirmingAction) return;
    setInput("");
    await sendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const roleBadge = capabilities?.roleLabel || "Assistant";
  const pendingCount = activePendingAction && activePendingAction.status === "Pending" ? 1 : 0;

  return (
    <div
      data-theme={isPmsRoute ? "admin" : undefined}
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end font-sans"
    >
      {/* Floating Chat Pop-up Window */}
      {isOpen && (
        <div
          className={cn(
            "mb-3 flex flex-col overflow-hidden rounded-3xl border border-border bg-card text-foreground shadow-2xl transition-all duration-200",
            isExpanded
              ? "h-[min(740px,86vh)] w-[min(560px,calc(100vw-2rem))]"
              : "h-[min(610px,82vh)] w-[min(420px,calc(100vw-2rem))]"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
                <Sparkles className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold tracking-tight truncate">
                    Velora Concierge AI
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary shrink-0">
                    <ShieldCheck className="size-2.5" />
                    {roleBadge}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {capabilities?.departmentScope
                    ? `Scoped to ${capabilities.departmentScope}`
                    : capabilities?.isAuthenticated
                      ? `Signed in as ${capabilities.displayName}`
                      : "Public Hotel Assistant"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowScopeInfo((v) => !v)}
                className={cn(
                  "rounded-xl text-muted-foreground hover:text-foreground",
                  showScopeInfo && "bg-muted text-foreground"
                )}
                title="View permissions & capabilities"
              >
                <Info className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowHistory((v) => !v)}
                className={cn(
                  "rounded-xl text-muted-foreground hover:text-foreground relative",
                  showHistory && "bg-muted text-foreground"
                )}
                title="Previous conversations"
              >
                <History className="size-4" />
                {conversations.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {conversations.length > 9 ? "9+" : conversations.length}
                  </span>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setShowHistory(false);
                  startNewChat();
                }}
                className="rounded-xl text-muted-foreground hover:text-foreground"
                title="New chat"
              >
                <Plus className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsExpanded((v) => !v)}
                className="hidden sm:inline-flex rounded-xl text-muted-foreground hover:text-foreground"
                title={isExpanded ? "Compact size" : "Expand size"}
              >
                {isExpanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsOpen(false)}
                className="rounded-xl text-muted-foreground hover:text-foreground"
                title="Minimize"
              >
                <ChevronDown className="size-4" />
              </Button>
            </div>
          </div>

          {/* Scope Info Banner (Collapsible) */}
          {showScopeInfo && capabilities && (
            <div className="border-b border-border bg-primary/5 px-4 py-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">
                  Active Access Scope: {capabilities.roleLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setShowScopeInfo(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {capabilities.scopeSummary}
              </p>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {capabilities.availableCapabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded-lg border border-border bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Body: Either History Drawer OR Active Chat */}
          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Saved Conversations</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Stored in PostgreSQL across reloads & logins for your account.
                  </p>
                </div>
                {conversations.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setClearHistoryOpen(true)}
                    className="h-7 rounded-xl px-2.5 text-[11px] text-destructive hover:text-destructive gap-1"
                  >
                    <Trash2 className="size-3" />
                    Clear All
                  </Button>
                )}
              </div>

              {conversations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border py-12 text-center px-4">
                  <MessageSquareText className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-xs font-medium text-foreground">No saved conversations yet</p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Start chatting to ask questions or automate tasks.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setShowHistory(false)}
                    className="mt-3 rounded-xl text-xs"
                  >
                    Start Conversation
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    return (
                      <div
                        key={conv.id}
                        className={cn(
                          "group flex items-start justify-between gap-2 rounded-2xl border p-3 transition cursor-pointer",
                          isActive
                            ? "border-primary/40 bg-primary/5"
                            : "border-border bg-background/60 hover:bg-muted/50"
                        )}
                        onClick={() => {
                          setShowHistory(false);
                          void selectConversation(conv.id);
                        }}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {conv.title}
                            </p>
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shrink-0">
                              {conv.roleContext}
                            </span>
                          </div>
                          {conv.lastMessagePreview && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {conv.lastMessagePreview}
                            </p>
                          )}
                          <p className="text-[10px] text-muted-foreground/80">
                            {new Date(conv.updatedAt).toLocaleString()} · {conv.messageCount} msgs
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteChatTarget(conv.id);
                          }}
                          className="rounded-xl text-muted-foreground hover:text-destructive shrink-0"
                          title="Delete conversation"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {loadingInit ? (
                  <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground gap-2">
                    <Loader2 className="size-5 animate-spin text-primary" />
                    Loading your assistant...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="space-y-4 pt-2">
                    <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <Bot className="size-4 text-primary" />
                        How can I help you today?
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {capabilities?.scopeSummary ||
                          "Ask naturally about rooms, bookings, hotel policies, or operational tasks within your permissions. Any action that changes data will ask for your confirmation first."}
                      </p>
                    </div>

                    {capabilities && capabilities.starterPrompts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Try Asking
                        </p>
                        <div className="grid gap-2">
                          {capabilities.starterPrompts.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => void sendMessage(prompt)}
                              className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background/70 px-3.5 py-2.5 text-left text-xs font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 transition"
                            >
                              <span>{prompt}</span>
                              <ArrowUpRight className="size-3.5 text-primary shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const pending = msg.pendingAction;
                    const isActivePending =
                      pending &&
                      pending.status === "Pending" &&
                      activePendingAction?.id === pending.id;

                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex flex-col gap-1.5",
                          isUser ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-end gap-2 max-w-[92%]",
                            isUser && "flex-row-reverse"
                          )}
                        >
                          <div
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px]",
                              isUser
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-foreground border border-border"
                            )}
                          >
                            {isUser ? <User className="size-3" /> : <Bot className="size-3.5" />}
                          </div>

                          <div
                            className={cn(
                              "rounded-2xl px-3.5 py-2.5 shadow-xs",
                              isUser
                                ? "bg-primary text-primary-foreground rounded-br-sm"
                                : "border border-border bg-background text-foreground rounded-bl-sm"
                            )}
                          >
                            {isUser ? (
                              <p className="text-xs leading-relaxed whitespace-pre-wrap">
                                {msg.content}
                              </p>
                            ) : msg.content ? (
                              <ChatMarkdown content={msg.content} />
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Loader2 className="size-3.5 animate-spin text-primary" />
                                {statusText || "Thinking..."}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Confirmation Card for Mutating Actions */}
                        {!isUser && pending && (
                          <div
                            className={cn(
                              "ml-8 w-[calc(100%-2rem)] rounded-2xl border p-3.5 space-y-2.5 shadow-xs",
                              pending.isDestructive
                                ? "border-amber-500/40 bg-amber-500/5"
                                : "border-primary/30 bg-primary/5"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {pending.isDestructive ? (
                                  <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                                )}
                                <p className="text-xs font-bold text-foreground truncate">
                                  {pending.actionTitle}
                                </p>
                              </div>
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0",
                                  pending.status === "Executed"
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                    : pending.status === "Cancelled" || pending.status === "Expired"
                                      ? "bg-muted text-muted-foreground"
                                      : pending.status === "Failed"
                                        ? "bg-destructive/15 text-destructive"
                                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                )}
                              >
                                {pending.status}
                              </span>
                            </div>

                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              {pending.impactSummary}
                            </p>

                            {pending.details.length > 0 && (
                              <div className="rounded-xl border border-border/70 bg-background/80 p-2.5 space-y-1">
                                {pending.details.map((d) => (
                                  <div
                                    key={d.label}
                                    className="flex items-start justify-between gap-2 text-[11px]"
                                  >
                                    <span className="text-muted-foreground shrink-0">
                                      {d.label}:
                                    </span>
                                    <span className="font-medium text-foreground text-right">
                                      {d.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {isActivePending && (
                              <div className="space-y-2 pt-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isConfirmingAction || isStreaming}
                                    onClick={() => void resolvePendingAction(pending.id, true)}
                                    className="h-8 rounded-xl px-3 text-xs gap-1"
                                  >
                                    {isConfirmingAction ? (
                                      <Loader2 className="size-3 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="size-3" />
                                    )}
                                    Confirm
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isConfirmingAction || isStreaming}
                                    onClick={() => setModalAction(pending)}
                                    className="h-8 rounded-xl px-2.5 text-xs gap-1"
                                  >
                                    <Expand className="size-3" />
                                    Modal
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={isConfirmingAction || isStreaming}
                                    onClick={() => void resolvePendingAction(pending.id, false)}
                                    className="h-8 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-destructive gap-1"
                                  >
                                    <XCircle className="size-3" />
                                    Cancel
                                  </Button>
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                  Click Confirm, open Modal, or reply <code className="font-semibold">confirm</code> / <code className="font-semibold">cancel</code> below.
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Deep Link Navigation Suggestions */}
                        {!isUser && msg.links && msg.links.length > 0 && (
                          <div className="ml-8 flex flex-wrap gap-1.5">
                            {msg.links.map((lnk) => {
                              const isExternal = /^https?:\/\//i.test(lnk.href);
                              return isExternal ? (
                                <a
                                  key={lnk.href + lnk.label}
                                  href={lnk.href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/15 transition"
                                >
                                  {lnk.label}
                                  <ArrowUpRight className="size-3" />
                                </a>
                              ) : (
                                <Link
                                  key={lnk.href + lnk.label}
                                  href={lnk.href}
                                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 transition"
                                >
                                  {lnk.label}
                                  <ArrowUpRight className="size-3 text-primary" />
                                </Link>
                              );
                            })}
                          </div>
                        )}

                        <span className="px-8 text-[10px] text-muted-foreground/70">
                          {formatShortTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}

                {isStreaming && statusText && messages[messages.length - 1]?.content !== "" && (
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground pl-8">
                    <Clock className="size-3 animate-pulse text-primary" />
                    <span>{statusText}</span>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>

              {/* Quick Suggestions Bar when Pending or Idle */}
              {activePendingAction && activePendingAction.status === "Pending" && !isStreaming && (
                <div className="border-t border-border/70 bg-amber-500/5 px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-foreground truncate">
                    Pending: {activePendingAction.actionTitle}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void sendMessage("confirm")}
                      className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
                    >
                      Reply confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalAction(activePendingAction)}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                    >
                      Review
                    </button>
                  </div>
                </div>
              )}

              {/* Input Composer */}
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="border-t border-border bg-muted/30 p-3 flex items-end gap-2"
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    activePendingAction?.status === "Pending"
                      ? "Type 'confirm', 'cancel', or modify your request..."
                      : "Ask naturally or request an action..."
                  }
                  disabled={isStreaming || isConfirmingAction}
                  className="flex-1 resize-none rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 max-h-28"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!input.trim() || isStreaming || isConfirmingAction}
                  className="size-10 shrink-0 rounded-2xl"
                  aria-label="Send message"
                >
                  {isStreaming ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating Launcher Button (Bottom-Right Corner) */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={cn(
          "group relative flex items-center gap-2.5 rounded-full border border-primary/20 bg-primary px-4 py-3 text-primary-foreground shadow-xl transition-all hover:scale-[1.03] active:scale-[0.98]",
          isOpen && "px-3.5"
        )}
        aria-label={isOpen ? "Close Velora Assistant" : "Open Velora Assistant"}
      >
        {isOpen ? (
          <X className="size-5" />
        ) : (
          <>
            <div className="relative">
              <Sparkles className="size-5" />
              {pendingCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white shadow">
                  !
                </span>
              )}
            </div>
            <span className="text-xs font-bold tracking-wide pr-0.5 hidden sm:inline">
              {isPmsRoute ? "PMS Assistant" : "Velora Concierge"}
            </span>
          </>
        )}
      </button>

      {/* Action Confirmation Review Modal */}
      <Dialog
        open={modalAction !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirmingAction) setModalAction(null);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {modalAction?.isDestructive ? (
                <AlertTriangle className="size-5 text-amber-500 shrink-0" />
              ) : (
                <CheckCircle2 className="size-5 text-primary shrink-0" />
              )}
              {modalAction?.actionTitle}
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              {modalAction?.impactSummary}
            </DialogDescription>
          </DialogHeader>

          {modalAction && modalAction.details.length > 0 && (
            <div className="rounded-2xl border border-border bg-muted/40 p-3.5 space-y-2">
              {modalAction.details.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-3 text-xs"
                >
                  <span className="text-muted-foreground shrink-0">{item.label}</span>
                  <span className="font-semibold text-foreground text-right">{item.value}</span>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isConfirmingAction}
              onClick={async () => {
                if (!modalAction) return;
                const id = modalAction.id;
                setModalAction(null);
                await resolvePendingAction(id, false);
              }}
              className="rounded-xl text-xs"
            >
              Cancel Action
            </Button>
            <Button
              type="button"
              disabled={isConfirmingAction}
              variant={modalAction?.isDestructive ? "destructive" : "default"}
              onClick={async () => {
                if (!modalAction) return;
                const id = modalAction.id;
                setModalAction(null);
                await resolvePendingAction(id, true);
              }}
              className="rounded-xl text-xs gap-1.5"
            >
              {isConfirmingAction && <Loader2 className="size-3.5 animate-spin" />}
              Confirm & Execute
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Single Conversation Modal */}
      <ConfirmModal
        isOpen={deleteChatTarget !== null}
        title="Delete Previous Chat"
        description="This permanently removes this conversation and its messages from your history."
        confirmText="Delete Chat"
        onConfirm={async () => {
          if (!deleteChatTarget) return;
          const target = deleteChatTarget;
          setDeleteChatTarget(null);
          await removeConversation(target);
        }}
        onClose={() => setDeleteChatTarget(null)}
      />

      {/* Clear All History Modal */}
      <ConfirmModal
        isOpen={clearHistoryOpen}
        title="Clear All Chat History"
        description="Are you sure you want to delete all previous conversations for your account? This cannot be undone."
        confirmText="Clear All Chats"
        onConfirm={async () => {
          setClearHistoryOpen(false);
          await clearAllHistory();
        }}
        onClose={() => setClearHistoryOpen(false)}
      />
    </div>
  );
}
