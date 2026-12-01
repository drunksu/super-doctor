"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * A circled information mark. The explanation stays hidden until hover, focus or tap —
 * the interface should not explain itself unless asked.
 */
export function InfoTip({
  text,
  align = "center",
  className,
}: {
  text: string;
  align?: "center" | "right";
  className?: string;
}) {
  const id = useId();
  return (
    <span className={cn("group/info relative inline-flex shrink-0", className)}>
      <button
        type="button"
        aria-label="查看说明"
        aria-describedby={id}
        className="grid size-[18px] place-items-center rounded-full border border-line-strong font-ui text-[12.5px] leading-none text-faint transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:border-brand focus-visible:text-brand"
      >
        i
      </button>
      <span
        id={id}
        role="tooltip"
        className={cn(
          "pointer-events-none invisible absolute top-[calc(100%+8px)] z-50 w-[264px] rounded-[8px] bg-ink px-3 py-2 text-left font-serif text-[12.5px] font-normal leading-[1.7] tracking-normal text-canvas opacity-0 transition-opacity duration-150",
          "group-hover/info:visible group-hover/info:opacity-100 group-focus-within/info:visible group-focus-within/info:opacity-100",
          align === "right" ? "right-0" : "left-1/2 -translate-x-1/2",
        )}
      >
        {text}
      </span>
    </span>
  );
}
