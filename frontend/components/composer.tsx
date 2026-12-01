"use client";

import { ArrowUp, Square } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/cn";

export type ComposerHandle = { focus: () => void };

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  streaming: boolean;
  placeholder?: string;
  className?: string;
};

export const Composer = forwardRef<ComposerHandle, ComposerProps>(function Composer(
  { value, onChange, onSend, onStop, streaming, placeholder, className },
  ref,
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => textareaRef.current?.focus(),
    }),
    [],
  );

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(Math.max(element.scrollHeight, 52), 168)}px`;
  }, [value]);

  const submit = useCallback(() => {
    const text = value.trim();
    if (!text || streaming) return;
    onSend(text);
  }, [onSend, streaming, value]);

  return (
    <div
      data-testid="composer"
      className={cn(
        "flex items-end gap-2 rounded-[14px] border border-line bg-surface px-3 py-2",
        "transition-[border-color,box-shadow] duration-150 focus-within:border-brand/60 focus-within:shadow-[0_0_0_3px_rgba(15,118,110,0.12)]",
        className,
      )}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            submit();
          }
        }}
        rows={1}
        aria-label="输入问诊内容"
        placeholder={placeholder ?? "描述你的症状，或直接提问…"}
        className="max-h-[168px] min-h-[52px] min-w-0 flex-1 resize-none bg-transparent px-1 py-2 font-serif text-[15px] leading-[1.7] text-ink outline-none placeholder:text-faint"
      />
      {streaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="停止生成"
          className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
        >
          <Square className="size-3 fill-current" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          onClick={submit}
          disabled={!value.trim()}
          aria-label="发送"
          className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-brand text-white transition-opacity hover:opacity-90 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
        >
          <ArrowUp className="size-4" strokeWidth={2.2} aria-hidden />
        </button>
      )}
    </div>
  );
});
