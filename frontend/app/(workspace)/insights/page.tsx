"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppMode } from "@/components/app-mode-provider";
import { EditorialHero, Masthead, SectionNo } from "@/components/editorial";
import { InfoTip } from "@/components/info-tip";
import { PageFooter } from "@/components/page-footer";
import { getInsights } from "@/lib/api";
import {
  DEMO_INSIGHTS,
  DEMO_REPORT,
  DEMO_SESSIONS,
  DEMO_VITALS,
} from "@/lib/demo-fixtures";
import { MARKER_STATUS_META, formatNumber } from "@/lib/format";
import type { Insights, MarkerStatus } from "@/lib/types";

type Indicator = {
  name: string;
  value: string;
  reference: string;
  status: MarkerStatus;
};

function buildIndicators(): Indicator[] {
  const latest = DEMO_VITALS[DEMO_VITALS.length - 1];
  const byName = (needle: string) =>
    DEMO_REPORT.markers.find((marker) => marker.name.includes(needle));

  const ldl = byName("低密度脂蛋白");
  const triglyceride = byName("甘油三酯");
  const glucose = byName("空腹血糖");

  return [
    {
      name: "收缩压",
      value: `${latest.systolic} mmHg`,
      reference: "<140",
      status: latest.systolic >= 140 ? "high" : "normal",
    },
    {
      name: "低密度脂蛋白",
      value: ldl ? `${ldl.value} ${ldl.unit ?? ""}`.trim() : "—",
      reference: ldl?.reference ?? "<3.4",
      status: ldl?.status ?? "normal",
    },
    {
      name: "甘油三酯",
      value: triglyceride ? `${triglyceride.value} ${triglyceride.unit ?? ""}`.trim() : "—",
      reference: triglyceride?.reference ?? "<1.7",
      status: triglyceride?.status ?? "normal",
    },
    {
      name: "空腹血糖",
      value: glucose ? `${glucose.value} ${glucose.unit ?? ""}`.trim() : "—",
      reference: glucose?.reference ?? "3.9–6.1",
      status: glucose?.status ?? "normal",
    },
  ];
}

function HeartRateChart() {
  const width = 560;
  const height = 64;
  const min = 60;
  const max = 90;
  const points = DEMO_VITALS.map((point, index) => {
    const x = 8 + (index / (DEMO_VITALS.length - 1)) * (width - 16);
    const y = 10 + (1 - (point.heartRate - min) / (max - min)) * (height - 20);
    return { x, y };
  });
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-16 w-full"
      role="img"
      aria-label={`近 ${DEMO_VITALS.length} 天静息心率趋势`}
      preserveAspectRatio="none"
    >
      <polyline
        points={points.map((point) => `${point.x},${point.y}`).join(" ")}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.75"
      />
      <circle cx={last.x} cy={last.y} r="3" fill="var(--primary)" />
    </svg>
  );
}

function SystolicChart() {
  const width = 560;
  const height = 160;
  const padX = 8;
  const padY = 16;
  const min = 90;
  const max = 170;
  const points = DEMO_VITALS.map((point, index) => {
    const x = padX + (index / (DEMO_VITALS.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (point.systolic - min) / (max - min)) * (height - padY * 2);
    return { x, y, value: point.systolic };
  });
  const last = points[points.length - 1];
  const targetY = padY + (1 - (140 - min) / (max - min)) * (height - padY * 2);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[180px] w-full"
      role="img"
      aria-label={`近 ${DEMO_VITALS.length} 天收缩压趋势，最近一次 ${last.value} mmHg`}
      preserveAspectRatio="none"
    >
      <line
        x1={padX}
        y1={targetY}
        x2={width - padX}
        y2={targetY}
        stroke="var(--border)"
        strokeDasharray="4 4"
      />
      <text x={padX} y={targetY - 5} fontSize="12.5" fill="var(--faint)">
        目标 140
      </text>
      <polyline
        points={points.map((point) => `${point.x},${point.y}`).join(" ")}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.5" fill="var(--primary)" />
    </svg>
  );
}

export default function InsightsPage() {
  const { mode } = useAppMode();
  const [safety, setSafety] = useState<Insights["safety"] | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (mode === "checking") return;
    if (mode === "live") {
      try {
        const data = await getInsights();
        setSafety(data.safety);
      } catch {
        setSafety(DEMO_INSIGHTS.safety);
      }
    } else {
      setSafety(DEMO_INSIGHTS.safety);
    }
    setLoading(false);
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const latest = DEMO_VITALS[DEMO_VITALS.length - 1];
  const previous = DEMO_VITALS[DEMO_VITALS.length - 2];
  const heartDelta = latest.heartRate - previous.heartRate;
  const indicators = buildIndicators();
  const abnormal = DEMO_REPORT.markers.filter((marker) => marker.status !== "normal").length;
  const safetyData = safety ?? { routine: 0, attention: 0, urgent: 0 };
  const safetyTotal = safetyData.routine + safetyData.attention + safetyData.urgent || 1;

  const pagePadding = "px-4 sm:px-10 xl:px-16";

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <div className={cnPage(pagePadding)}>
        <Masthead
          label="Super-Doctor · 洞察"
          tip="健康指标来自最近一次体检报告与问诊记录，每天汇总。"
        />
        <EditorialHero
          title={
            <>
              身体的变化，
              <br />
              <em>看得见</em>。
            </>
          }
          aside={
            <>
              近 {DEMO_VITALS.length} 天
              <br />
              最近一次 {latest.date}
            </>
          }
        />

        <div className="grid grid-cols-2 gap-x-8 border-b border-line py-6 lg:grid-cols-4 lg:gap-x-12">
          {[
            {
              label: "静息心率",
              value: String(latest.heartRate),
              unit: "bpm",
              note: heartDelta === 0 ? "与昨日持平" : `较昨日 ${heartDelta > 0 ? "+" : ""}${heartDelta}`,
            },
            {
              label: "收缩压（晨）",
              value: String(latest.systolic),
              unit: "mmHg",
              note: latest.systolic >= 140 ? "高于目标 140" : "在目标范围内",
            },
            {
              label: "异常指标",
              value: String(abnormal),
              unit: "项",
              note: "来自最近一次体检",
            },
            {
              label: "问诊记录",
              value: String(DEMO_SESSIONS.length),
              unit: "次",
              note: "含报告解读",
            },
          ].map((item) => (
            <div key={item.label} className="py-3">
              <p className="font-ui text-[12.5px] tracking-[0.08em] text-faint">
                {item.label}
              </p>
              <p className="mt-2 font-serif text-[32px] font-extrabold leading-none tabular-nums text-ink">
                {item.value}
                <span className="ml-1 text-[13px] font-normal text-muted">{item.unit}</span>
              </p>
              <p className="mt-2 text-[12.5px] text-muted">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-x-12 border-b border-line py-6 lg:grid-cols-[1.15fr_1fr]">
          <section className="pb-6 lg:pb-0">
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-[18px] font-bold text-ink">收缩压趋势</h2>
              <InfoTip text="每天取晨起后第一次测量的收缩压，虚线为 140 mmHg 目标线。" />
            </div>
            <div className="mt-4">
              <SystolicChart />
            </div>
            <div className="mt-2 flex justify-between text-[12.5px] text-faint">
              <span>{DEMO_VITALS[0].date}</span>
              <span>{latest.date}</span>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[12.5px] text-faint">
              <span>静息心率 · 14 天</span>
              <span className="tabular-nums text-ink">{latest.heartRate} bpm</span>
            </div>
            <HeartRateChart />
          </section>

          <section className="lg:border-l lg:border-line lg:pl-10">
            <h2 className="font-serif text-[18px] font-bold text-ink">重点关注指标</h2>
            <table className="mt-3 w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[12.5px] text-faint">
                  <th className="w-5 py-2 font-normal" aria-label="状态" />
                  <th className="py-2 font-normal">指标</th>
                  <th className="py-2 text-right font-normal">结果</th>
                  <th className="py-2 text-right font-normal">参考</th>
                </tr>
              </thead>
              <tbody>
                {indicators.map((indicator) => {
                  const meta = MARKER_STATUS_META[indicator.status];
                  return (
                    <tr key={indicator.name} className="border-b border-dashed border-line last:border-b-0">
                      <td className="py-2.5">
                        <span
                          className="block size-2 rounded-full"
                          style={{ backgroundColor: meta.dot }}
                          title={meta.label}
                          aria-label={meta.label}
                        />
                      </td>
                      <td className="py-2.5 text-ink">{indicator.name}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted">
                        {indicator.value}
                      </td>
                      <td className="py-2.5 text-right text-[12.5px] text-faint">
                        {indicator.reference}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>

        <section className="flex items-start gap-5 border-b border-line py-6">
          <SectionNo>01</SectionNo>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-[18px] font-bold text-ink">安全分级</h2>
              <span className="text-[12.5px] text-faint">
                共 {formatNumber(safetyTotal)} 次问诊
              </span>
            </div>
            {loading ? (
              <div className="skeleton mt-4 h-2 w-full" />
            ) : (
              <>
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-surface-2">
                  {[
                    { key: "routine", value: safetyData.routine, color: MARKER_STATUS_META.normal.dot },
                    { key: "attention", value: safetyData.attention, color: MARKER_STATUS_META.high.dot },
                    { key: "urgent", value: safetyData.urgent, color: MARKER_STATUS_META.critical.dot },
                  ].map((segment) => (
                    <span
                      key={segment.key}
                      style={{
                        width: `${(segment.value / safetyTotal) * 100}%`,
                        backgroundColor: segment.color,
                      }}
                      aria-hidden
                    />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12.5px] text-muted">
                  {[
                    { label: "常规", value: safetyData.routine, color: MARKER_STATUS_META.normal.dot },
                    { label: "需关注", value: safetyData.attention, color: MARKER_STATUS_META.high.dot },
                    { label: "紧急", value: safetyData.urgent, color: MARKER_STATUS_META.critical.dot },
                  ].map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1.5">
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden
                      />
                      {item.label}
                      <span className="tabular-nums text-ink">{formatNumber(item.value)}</span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <PageFooter className={pagePadding} right="引用：中文临床指南库" />
    </div>
  );
}

function cnPage(pagePadding: string): string {
  return `min-h-0 flex-1 overflow-y-auto ${pagePadding}`;
}
