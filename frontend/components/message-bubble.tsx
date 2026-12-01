"use client";

import { ArrowUpRight, Quote } from "lucide-react";
import { SafetyBanner } from "@/components/safety-banner";
import { Spinner } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { toolLabel } from "@/lib/format";
import type { Citation, ToolChip, UiMessage } from "@/lib/types";

type CitationHandler = (citation: Citation, index: number, messageId: string) => void;

function CitationChip({
  index,
  citation,
  messageId,
  onCitationClick,
  highlighted,
}: {
  index: number;
  citation: Citation | undefined;
  messageId: string;
  onCitationClick?: CitationHandler;
  highlighted: boolean;
}) {
  const label = index + 1;
  const tooltip = citation ? (
    <span className="block w-[286px]">
      <span className="flex items-center gap-1.5">
        <span className="grid size-4 place-items-center rounded-[3px] bg-brand-soft text-[12.5px] font-semibold text-brand">
          {label}
        </span>
        <span className="text-[13px] font-semibold text-ink">{citation.title}</span>
      </span>
      <span className="mt-1 block text-[13px] leading-[1.6] text-muted">
        {citation.source}
        {citation.section ? ` · ${citation.section}` : ""}
      </span>
      <span className="mt-1.5 block border-t border-line pt-1.5 text-[13px] leading-[1.65] text-ink">
        {citation.snippet}
      </span>
    </span>
  ) : (
    <span className="block w-[180px] text-[13px] text-muted">引用正在加载…</span>
  );

  return (
    <Tooltip content={tooltip} side="top" className="mx-0.5 align-baseline">
      <button
        type="button"
        id={`citation-chip-${messageId}-${index}`}
        onClick={() => citation && onCitationClick?.(citation, index, messageId)}
        aria-label={
          citation
            ? `引用 ${label}：${citation.title}，${citation.source}`
            : `引用 ${label}`
        }
        className={cn(
          "relative -top-[2px] inline-flex h-[17px] min-w-[18px] items-center justify-center rounded-[4px] px-1 text-[12.5px] font-semibold leading-none transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1",
          citation
            ? "bg-brand-soft text-brand hover:bg-brand hover:text-white"
            : "bg-surface-2 text-faint",
          highlighted && "ring-highlight",
        )}
      >
        {label}
      </button>
    </Tooltip>
  );
}

function InlineText({
  text,
  message,
  citations,
  onCitationClick,
  highlightIndex,
}: {
  text: string;
  message: UiMessage;
  citations: Citation[];
  onCitationClick?: CitationHandler;
  highlightIndex: number | null;
}) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\d{1,2}\])/g);
  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) {
          return (
            <strong key={`b-${index}`} className="font-semibold text-ink">
              {bold[1]}
            </strong>
          );
        }
        const marker = /^\[(\d{1,2})\]$/.exec(part);
        if (marker) {
          const citationIndex = Number(marker[1]) - 1;
          return (
            <CitationChip
              key={`c-${index}`}
              index={citationIndex}
              citation={citations[citationIndex]}
              messageId={message.id}
              onCitationClick={onCitationClick}
              highlighted={highlightIndex === citationIndex}
            />
          );
        }
        return <span key={`t-${index}`}>{part}</span>;
      })}
    </>
  );
}

function RichContent({
  message,
  onCitationClick,
  highlightIndex,
}: {
  message: UiMessage;
  onCitationClick?: CitationHandler;
  highlightIndex: number | null;
}) {
  const content = message.content;
  const citations = message.citations;
  const hasMarkers = /\[\d{1,2}\]/.test(content);

  if (!content) {
    return (
      <div className="flex items-center gap-1.5 py-1.5" aria-label="正在生成回答">
        <span className="size-1.5 animate-bounce rounded-full bg-line-strong [animation-delay:-0.2s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-line-strong [animation-delay:-0.1s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-faint" />
      </div>
    );
  }

  const lines = content.split("\n");
  const streaming = Boolean(message.streaming);

  return (
    <div className="break-words font-serif text-[15px] leading-[1.85] text-ink [overflow-wrap:anywhere]">
      {lines.map((line, index) => {
        const isLast = index === lines.length - 1;
        const caret = isLast && streaming ? <span className="caret" aria-hidden /> : null;

        if (!line.trim()) {
          if (isLast && streaming) {
            return (
              <p key={index} className="min-h-[1.4em]">
                {caret}
              </p>
            );
          }
          return <div key={index} className="h-2.5" aria-hidden />;
        }

        const bullet = /^[·•]\s+(.*)$/.exec(line);
        if (bullet) {
          return (
            <div key={index} className="mt-1 flex gap-2.5">
              <span className="mt-[11px] size-[5px] shrink-0 rounded-full bg-brand/60" aria-hidden />
              <p className="min-w-0 flex-1">
                <InlineText
                  text={bullet[1]}
                  message={message}
                  citations={citations}
                  onCitationClick={onCitationClick}
                  highlightIndex={highlightIndex}
                />
                {caret}
              </p>
            </div>
          );
        }

        const numbered = /^(\d+)[.、]\s+(.*)$/.exec(line);
        if (numbered) {
          return (
            <div key={index} className="mt-1 flex gap-2">
              <span className="mt-[3px] w-5 shrink-0 text-[14px] leading-[1.7] tabular-nums text-muted">
                {numbered[1]}.
              </span>
              <p className="min-w-0 flex-1">
                <InlineText
                  text={numbered[2]}
                  message={message}
                  citations={citations}
                  onCitationClick={onCitationClick}
                  highlightIndex={highlightIndex}
                />
                {caret}
              </p>
            </div>
          );
        }

        return (
          <p key={index} className="min-h-[1.4em]">
            <InlineText
              text={line}
              message={message}
              citations={citations}
              onCitationClick={onCitationClick}
              highlightIndex={highlightIndex}
            />
            {caret}
          </p>
        );
      })}

      {!hasMarkers && citations.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
          <Quote className="size-3.5" aria-hidden />
          <span>引用</span>
          {citations.map((citation, index) => (
            <CitationChip
              key={`fallback-${citation.id}`}
              index={index}
              citation={citation}
              messageId={message.id}
              onCitationClick={onCitationClick}
              highlighted={highlightIndex === index}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ToolChips({ tools }: { tools: ToolChip[] }) {
  const seen = new Map<string, ToolChip>();
  for (const tool of tools) {
    const current = seen.get(tool.name);
    if (!current || tool.status === "finished") seen.set(tool.name, tool);
  }
  const rows = [...seen.values()];
  if (rows.length === 0) return null;

  return (
    <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-faint">
      {rows.map((tool) => (
        <span key={tool.key} className="inline-flex items-center gap-1">
          {tool.status === "started" ? (
            <Spinner className="size-2.5 text-brand" />
          ) : (
            <span className="size-1.5 rounded-full bg-brand/55" aria-hidden />
          )}
          {toolLabel(tool.name)}
        </span>
      ))}
    </div>
  );
}

export function MessageBubble({
  message,
  onCitationClick,
  onQuickReply,
  highlightIndex = null,
}: {
  message: UiMessage;
  onCitationClick?: CitationHandler;
  onQuickReply?: (text: string) => void;
  highlightIndex?: number | null;
}) {
  if (message.role === "user") {
    return (
      <div className="animate-fade-up flex justify-end" data-message-role="user">
        <div className="max-w-[86%] rounded-[14px_14px_4px_14px] border border-brand/15 bg-brand-soft px-4 py-2.5 sm:max-w-[72%]">
          <p className="whitespace-pre-wrap break-words font-serif text-[15px] leading-[1.75] text-ink">
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  const showSafety = message.safety && message.safety.level !== "routine";

  return (
    <div className="animate-fade-up" data-message-role="assistant">
      <div className="max-w-[92%]">
        {showSafety && message.safety ? (
          <SafetyBanner safety={message.safety} className="mb-2.5" />
        ) : null}
        <div
          className="rounded-[14px_14px_14px_4px] border border-line bg-surface px-5 py-4"
          aria-busy={message.streaming || undefined}
        >
          {message.tools && message.tools.length > 0 ? (
            <ToolChips tools={message.tools} />
          ) : null}
          <RichContent
            message={message}
            onCitationClick={onCitationClick}
            highlightIndex={highlightIndex}
          />

          {message.stopped ? (
            <p className="mt-3 border-t border-line pt-2.5 text-[12.5px] text-muted">
              已停止生成
            </p>
          ) : null}

          {message.error ? (
            <p
              role="alert"
              className="mt-3 rounded-[8px] border border-line-strong bg-surface-2 px-3 py-2 text-[13px] leading-[1.6] text-ink"
            >
              {message.error}
            </p>
          ) : null}

          {message.interrupt && !message.streaming ? (
            <div className="mt-3.5">
              <p className="font-serif text-[15px] leading-[1.7] text-ink">
                {message.interrupt.question}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {message.interrupt.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onQuickReply?.(option)}
                    className="group inline-flex items-center gap-1 rounded-[8px] border border-line-control bg-surface px-3 py-1.5 text-[12.5px] text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                  >
                    {option}
                    <ArrowUpRight
                      className="size-3 text-faint transition-colors group-hover:text-brand"
                      aria-hidden
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
