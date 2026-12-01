"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ageFromBirthYear, bmiFromProfile, bmiLabel, sexLabel } from "@/lib/format";
import type { Citation, IntakeSnapshot, PatientProfile, SafetyFlag } from "@/lib/types";

function Row({
  label,
  value,
  dot,
}: {
  label: string;
  value: string;
  dot?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-line py-2 text-[13px] last:border-b-0">
      <span className="flex items-center gap-2 text-muted">
        {dot ? (
          <span className={cn("size-2 shrink-0 rounded-full", dot)} aria-hidden />
        ) : null}
        {label}
      </span>
      <span className="text-right text-ink">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2 font-ui text-[12.5px] font-medium tracking-[0.12em] text-faint">
      {children}
    </h3>
  );
}

export type ContextPanelProps = {
  profile: PatientProfile | null;
  intake: IntakeSnapshot | null;
  safety: SafetyFlag | null;
  citations: Citation[];
  activeCitationId?: string | null;
  onCitationClick?: (citation: Citation, index: number) => void;
  className?: string;
  onClose?: () => void;
};

export function ContextPanel({
  profile,
  intake,
  safety,
  citations,
  activeCitationId,
  onCitationClick,
  className,
  onClose,
}: ContextPanelProps) {
  const citationRefs = useRef(new Map<string, HTMLButtonElement>());
  const age = ageFromBirthYear(profile?.birth_year ?? null);
  const bmi = bmiFromProfile(profile);
  const percent = Math.round((intake?.completeness ?? 0) * 100);
  const condition = intake?.chief_complaint ?? profile?.conditions[0] ?? "尚未记录";
  const safetyLevel = safety?.level ?? "routine";
  const safetyLabel =
    safetyLevel === "urgent" ? "紧急" : safetyLevel === "attention" ? "需关注" : "常规";
  const safetyDot =
    safetyLevel === "urgent"
      ? "bg-danger"
      : safetyLevel === "attention"
        ? "bg-warn"
        : "bg-brand";

  useEffect(() => {
    if (!activeCitationId) return;
    citationRefs.current.get(activeCitationId)?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeCitationId]);

  return (
    <aside
      data-testid="context-panel"
      className={cn(
        "flex h-full w-full flex-col border-l border-line bg-canvas",
        className,
      )}
      aria-label="健康档案与关键指标"
    >
      {onClose ? (
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 xl:hidden">
          <span className="font-serif text-[15px] font-semibold text-ink">健康档案</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭健康档案"
            className="grid size-7 place-items-center rounded-full text-faint hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        <section>
          {onClose ? null : <SectionTitle>健康档案</SectionTitle>}
          <Row
            label="年龄 / 性别"
            value={`${age ?? "—"} · ${sexLabel(profile?.sex ?? null)}`}
          />
          <Row
            label="过敏史"
            value={profile?.allergies.length ? profile.allergies.join("、") : "无记录"}
          />
          <Row
            label="慢病史"
            value={profile?.conditions.length ? profile.conditions.join("、") : "无记录"}
          />
          <Row
            label="当前用药"
            value={profile?.medications.length ? profile.medications.join("、") : "无记录"}
          />
          <Row label="本次会话" value={condition} />
        </section>

        <section className="mt-7">
          <SectionTitle>关键指标</SectionTitle>
          <Row
            label="BMI"
            value={bmi ? `${bmi} · ${bmiLabel(bmi)}` : "—"}
          />
          <Row label="问诊完整度" value={`${percent}%`} />
          <Row label="安全分级" value={safetyLabel} dot={safetyDot} />
          <Row label="指南引用" value={`${citations.length} 条`} />
        </section>

        <section className="mt-7">
          <SectionTitle>引用来源</SectionTitle>
          {citations.length === 0 ? (
            <p className="text-[12.5px] leading-[1.7] text-faint">
              回答生成后会列出指南出处。
            </p>
          ) : (
            <div>
              {citations.map((citation, index) => {
                const active = activeCitationId === citation.id;
                return (
                  <button
                    key={`${citation.id}-${index}`}
                    ref={(element) => {
                      if (element) citationRefs.current.set(citation.id, element);
                      else citationRefs.current.delete(citation.id);
                    }}
                    type="button"
                    onClick={() => onCitationClick?.(citation, index)}
                    className={cn(
                      "flex w-full items-start gap-2 border-b border-dashed border-line py-2.5 text-left text-[12.5px] leading-[1.6] transition-colors last:border-b-0",
                      active ? "text-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    <span className="mt-px shrink-0 font-semibold text-brand">§</span>
                    <span className="min-w-0">
                      <span className="block truncate">{citation.title}</span>
                      <span className="mt-0.5 block truncate text-faint">
                        {citation.source}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
