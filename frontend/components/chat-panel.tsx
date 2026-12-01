"use client";

import { ArrowDown, Menu, PanelRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AgentTimeline } from "@/components/agent-timeline";
import { Composer, type ComposerHandle } from "@/components/composer";
import { InfoTip } from "@/components/info-tip";
import { MessageBubble } from "@/components/message-bubble";
import { PageFooter } from "@/components/page-footer";
import { UploadNotice, type ReportUploadState } from "@/components/upload-notice";
import { cn } from "@/lib/cn";
import type { Citation, TimelineChip, UiMessage } from "@/lib/types";

export type ChatPanelProps = {
  sessionKey: string;
  title: string;
  messages: UiMessage[];
  loading: boolean;
  streaming: boolean;
  timeline: TimelineChip[] | null;
  memories: string[] | null;
  upload: ReportUploadState | null;
  highlight: { messageId: string; index: number } | null;
  onSend: (text: string) => void;
  onStop: () => void;
  onUpload: (file: File) => void;
  onDismissUpload: () => void;
  onNew: () => void;
  onOpenSessions: () => void;
  onOpenContext: () => void;
  onCitationClick: (citation: Citation, index: number, messageId: string) => void;
};

export function ChatPanel({
  sessionKey,
  title,
  messages,
  loading,
  streaming,
  timeline,
  memories,
  upload,
  highlight,
  onSend,
  onStop,
  onUpload,
  onDismissUpload,
  onNew,
  onOpenSessions,
  onOpenContext,
  onCitationClick,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [pinned, setPinned] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<ComposerHandle>(null);

  const lastContentLength = messages.length
    ? messages[messages.length - 1].content.length
    : 0;
  const lastAssistantId = [...messages].reverse().find((item) => item.role === "assistant")?.id;

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior });
    setPinned(true);
  }, []);

  useEffect(() => {
    setPinned(true);
    const element = scrollRef.current;
    if (!element) return;
    const frame = requestAnimationFrame(() => {
      element.scrollTop = element.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [sessionKey]);

  useEffect(() => {
    if (!pinned) return;
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [messages.length, lastContentLength, streaming, pinned]);

  const handleScroll = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    setPinned(distance < 72);
  }, []);

  const send = useCallback(
    (text?: string) => {
      const value = (text ?? draft).trim();
      if (!value || streaming) return;
      onSend(value);
      setDraft("");
      setPinned(true);
      requestAnimationFrame(() => {
        const element = scrollRef.current;
        if (element) element.scrollTop = element.scrollHeight;
      });
    },
    [draft, onSend, streaming],
  );

  const home = messages.length === 0 && !loading;

  if (home) {
    return (
      <section
        data-testid="chat-panel"
        className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-canvas"
        aria-label="问诊"
      >
        <header className="grid h-14 shrink-0 grid-cols-[1fr_auto] items-center gap-4 border-b border-line px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-7">
          <p className="font-serif text-[15px] font-bold tracking-[0.02em] text-ink">
            Super-Doctor
          </p>
          <p className="hidden text-[12.5px] tracking-[0.08em] text-faint sm:block">
            问诊
          </p>
          <div className="flex items-center justify-end gap-4 text-[12.5px] text-muted">
            <button
              type="button"
              onClick={onNew}
              className="transition-colors hover:text-ink"
            >
              新会话
            </button>
            <button
              type="button"
              onClick={onOpenSessions}
              className="transition-colors hover:text-ink"
            >
              历史
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 pb-[6vh]">
          <div className="mb-11 flex items-center gap-2.5">
            <h1 className="t-hero text-center">
              今天，
              <br className="sm:hidden" />
              身体哪里不对劲？
            </h1>
            <InfoTip
              text="像和一位全科医生聊天：先分诊，再逐步问清，最后给出可查证的建议。"
              className="translate-y-1"
            />
          </div>
          <div className="w-full max-w-[640px]">
            <UploadNotice upload={upload} onDismiss={onDismissUpload} />
            <Composer
              ref={composerRef}
              value={draft}
              onChange={setDraft}
              onSend={(text) => send(text)}
              onStop={onStop}
              onFile={onUpload}
              streaming={streaming}
              placeholder="描述你的症状，或直接提问…"
            />
          </div>
        </div>

        <PageFooter />
      </section>
    );
  }

  return (
    <section
      data-testid="chat-panel"
      className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-canvas"
      aria-label="问诊对话"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {streaming
          ? "Super-Doctor 正在生成回答"
          : loading
            ? "正在加载会话"
            : "回答已完成"}
      </div>

      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
        <button
          type="button"
          onClick={onOpenSessions}
          aria-label="打开问诊记录"
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink lg:hidden"
        >
          <Menu className="size-[18px]" aria-hidden />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-serif text-[14px] font-semibold text-ink">
          {title}
        </h1>
        <div className="flex items-center gap-4 text-[12.5px] text-muted">
          <button
            type="button"
            onClick={onNew}
            className="transition-colors hover:text-ink"
          >
            新会话
          </button>
          <button
            type="button"
            onClick={onOpenSessions}
            className="transition-colors hover:text-ink"
          >
            历史
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenContext}
          aria-label="查看健康档案"
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink xl:hidden"
        >
          <PanelRight className="size-[17px]" aria-hidden />
        </button>
      </header>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable]"
        aria-live="off"
      >
        <div className="mx-auto flex min-h-full w-full max-w-[820px] flex-col px-4 py-6 sm:px-8 sm:py-8">
          {loading ? (
            <div className="space-y-7" aria-label="正在加载会话">
              {[0, 1, 2].map((item) => (
                <div key={item} className={cn("flex gap-3", item === 1 && "justify-end")}>
                  <div className={cn("space-y-2", item === 1 ? "w-[55%]" : "flex-1")}>
                    <div className="skeleton h-3 w-24" />
                    <div className="skeleton h-20 w-full rounded-[10px]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-7">
              {messages.map((message) => (
                <div key={message.id}>
                  {message.id === lastAssistantId && timeline ? (
                    <AgentTimeline
                      chips={timeline}
                      running={streaming}
                      memories={memories}
                    />
                  ) : null}
                  <MessageBubble
                    message={message}
                    onCitationClick={onCitationClick}
                    onQuickReply={(text) => send(text)}
                    highlightIndex={
                      highlight?.messageId === message.id ? highlight.index : null
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {!pinned && messages.length > 0 ? (
          <div className="pointer-events-none sticky bottom-3 z-30 flex justify-center">
            <button
              type="button"
              onClick={() => scrollToBottom()}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[12.5px] text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
            >
              <ArrowDown className="size-3.5" aria-hidden />
              回到最新
            </button>
          </div>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-line px-3 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-[820px]">
          <UploadNotice upload={upload} onDismiss={onDismissUpload} />
          <Composer
            ref={composerRef}
            value={draft}
            onChange={setDraft}
            onSend={(text) => send(text)}
            onStop={onStop}
            onFile={onUpload}
            streaming={streaming}
            placeholder="继续描述，或回答医生的问题…"
          />
        </div>
      </div>

      <PageFooter />
    </section>
  );
}
