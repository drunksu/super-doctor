"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { InfoTip } from "@/components/info-tip";
import { cn } from "@/lib/cn";
import type { TimelineChip } from "@/lib/types";

/**
 * A quiet run line, not a dashboard: four small dots and labels above the answer.
 * The explanation lives in the circled i, hidden until asked for.
 */
export function AgentTimeline({
  chips,
  running,
  memories,
  className,
}: {
  chips: TimelineChip[];
  running: boolean;
  memories?: string[] | null;
  className?: string;
}) {
  const [memoryOpen, setMemoryOpen] = useState(false);
  const steps = chips.filter((chip) => chip.agent !== "report");

  if (steps.length === 0) return null;

  return (
    <div className={cn("mb-4", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
        {steps.map((chip, index) => (
          <span key={chip.agent} className="inline-flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5",
                chip.status === "running"
                  ? "text-brand"
                  : chip.status === "done"
                    ? "text-muted"
                    : "text-faint",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  chip.status === "running"
                    ? "animate-pulse bg-brand"
                    : chip.status === "done"
                      ? "bg-brand/55"
                      : "bg-line-strong",
                )}
                aria-hidden
              />
              {chip.label ?? "处理中"}
            </span>
            {index < steps.length - 1 ? (
              <span className="text-line-strong" aria-hidden>
                →
              </span>
            ) : null}
          </span>
        ))}
        <InfoTip
          text="四个智能体依次处理：分诊判断紧急度，问诊补齐信息，全科给出建议，安全审查复核风险。"
        />
      </div>

      {memories && memories.length > 0 ? (
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setMemoryOpen((open) => !open)}
            aria-expanded={memoryOpen}
            className="inline-flex items-center gap-1 text-[12.5px] text-faint transition-colors hover:text-ink"
          >
            长期记忆 ×{memories.length}
            <ChevronDown
              className={cn(
                "size-3 transition-transform duration-150",
                memoryOpen && "rotate-180",
              )}
              aria-hidden
            />
          </button>
          {memoryOpen ? (
            <ul className="mt-1 space-y-0.5">
              {memories.map((memory) => (
                <li key={memory} className="text-[12.5px] leading-[1.6] text-faint">
                  · {memory}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {running ? <span className="sr-only">正在生成回答</span> : null}
    </div>
  );
}
