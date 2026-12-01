import type { ReactNode } from "react";
import { InfoTip } from "@/components/info-tip";

/** The magazine masthead: one heavy rule, a small label, an optional explanation. */
export function Masthead({ label, tip }: { label: string; tip?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b-2 border-ink pb-4 pt-7">
      <p className="text-[20px] font-extrabold tracking-[0.06em] text-ink">{label}</p>
      {tip ? <InfoTip text={tip} align="right" /> : null}
    </div>
  );
}

/** The editorial opener: a large serif statement and an optional narrow aside. */
export function EditorialHero({
  title,
  aside,
}: {
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line py-7">
      <h1 className="t-hero">{title}</h1>
      {aside ? (
        <div className="text-right text-[12.5px] leading-[2] text-faint">{aside}</div>
      ) : null}
    </div>
  );
}

/** A numbered chapter heading in the editorial layout. */
export function SectionNo({ children }: { children: ReactNode }) {
  return (
    <span className="w-8 shrink-0 text-[12.5px] tracking-[0.1em] text-faint">
      {children}
    </span>
  );
}
