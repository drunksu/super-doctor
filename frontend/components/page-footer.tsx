import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One disclaimer line at the bottom of a page, never repeated inside modules. */
export function PageFooter({
  right,
  className,
}: {
  right?: ReactNode;
  className?: string;
}) {
  return (
    <footer
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-[12.5px] text-faint sm:px-6",
        className,
      )}
    >
      <span>AI 建议不能替代医生诊断</span>
      {right ? <span>{right}</span> : null}
    </footer>
  );
}
