"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  FileText,
  LoaderCircle,
  Plus,
  UploadCloud,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAppMode } from "@/components/app-mode-provider";
import { CitationCard } from "@/components/citation-card";
import { EditorialHero, Masthead, SectionNo } from "@/components/editorial";
import { MarkerTable } from "@/components/marker-table";
import { PageFooter } from "@/components/page-footer";
import { ApiError, getReport, listReports, uploadReport } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  findDemoReport,
  loadDemoReports,
  loadSampleReport,
  saveDemoReport,
} from "@/lib/demo-store";
import { MARKER_STATUS_META, formatDate } from "@/lib/format";
import { loadModelConfig } from "@/lib/model-config";
import {
  IMAGE_REPORT_GUIDANCE,
  isImageReport,
  validateReportFile,
} from "@/lib/report-upload";
import type { ReportInsight, ReportListItem } from "@/lib/types";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";

type Phase = "index" | "uploading" | "parsing" | "ready" | "failed";

export default function ReportsPage() {
  const { mode } = useAppMode();
  const [phase, setPhase] = useState<Phase>("index");
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [report, setReport] = useState<ReportInsight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [pendingName, setPendingName] = useState("");
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const alive = useRef(true);

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => {
      window.clearTimeout(timer);
      window.clearInterval(timer);
    });
    timers.current = [];
  }, []);

  const track = useCallback((timer: number) => {
    timers.current.push(timer);
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const loadList = useCallback(async () => {
    if (mode === "checking") return;
    if (mode === "live") {
      try {
        const rows = await listReports();
        setReports(rows);
      } catch {
        setReports([]);
        setError("无法读取报告列表");
      } finally {
        setLoadingList(false);
      }
      return;
    }
    const rows = loadDemoReports();
    setReports(rows);
    setLoadingList(false);
  }, [mode]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const startProgress = useCallback(
    (from: number) => {
      setProgress(from);
      const interval = window.setInterval(() => {
        setProgress((value) =>
          value >= 92 ? value : Math.min(92, value + Math.max(1, Math.round((94 - value) / 9))),
        );
      }, 260);
      track(interval);
    },
    [track],
  );

  const loadDemo = useCallback(
    (filename?: string) => {
      clearTimers();
      setError(null);
      setReport(null);
      setChecked(new Set());
      setPendingName(filename ?? "2026-05-年度体检报告.pdf");
      setPhase("parsing");
      startProgress(14);
      const timer = window.setTimeout(() => {
        if (!alive.current) return;
        clearTimers();
        const sample = loadSampleReport(filename);
        const demo: ReportInsight = {
          ...sample,
          id: `report-demo-${Date.now().toString(36)}`,
          filename: sample.filename,
          created_at: new Date().toISOString(),
          status: "ready",
        };
        saveDemoReport(demo);
        setReport(demo);
        setProgress(100);
        setPhase("ready");
        void loadList();
      }, 1400);
      track(timer);
    },
    [clearTimers, loadList, startProgress, track],
  );

  const poll = useCallback(
    async (id: string, attempt: number): Promise<void> => {
      try {
        const data = await getReport(id);
        if (!alive.current) return;
        if (data.status === "ready") {
          clearTimers();
          setReport(data);
          setProgress(100);
          setPhase("ready");
          void loadList();
          return;
        }
        if (data.status === "failed") {
          clearTimers();
          setPhase("failed");
          setError("报告解析失败，请更换文件后重试");
          return;
        }
        setProgress((value) => Math.min(92, value + 3));
        track(window.setTimeout(() => void poll(id, attempt + 1), 1300));
      } catch (pollError) {
        if (!alive.current) return;
        if (attempt >= 4) {
          clearTimers();
          setPhase("failed");
          setError(
            pollError instanceof ApiError ? pollError.message : "报告解析超时，请稍后重试",
          );
          return;
        }
        track(window.setTimeout(() => void poll(id, attempt + 1), 1600));
      }
    },
    [clearTimers, loadList, track],
  );

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setReport(null);
      setChecked(new Set());
      setPendingName(file.name);

      const invalid = validateReportFile(file);
      if (invalid) {
        setPhase("failed");
        setError(invalid);
        return;
      }
      if (isImageReport(file)) {
        const config = loadModelConfig();
        if (mode !== "live" || config?.vision === false) {
          setPhase("failed");
          setError(IMAGE_REPORT_GUIDANCE);
          return;
        }
      }

      if (mode !== "live") {
        loadDemo(file.name);
        return;
      }

      setPhase("uploading");
      setProgress(4);
      try {
        const uploaded = await uploadReport(file);
        if (!alive.current) return;
        setPhase("parsing");
        startProgress(12);
        void poll(uploaded.report_id, 0);
      } catch (uploadError) {
        if (!alive.current) return;
        setPhase("failed");
        setError(
          uploadError instanceof ApiError ? uploadError.message : "上传失败，请检查网络后重试",
        );
      }
    },
    [loadDemo, mode, poll, startProgress],
  );

  const openReport = useCallback(
    async (item: ReportListItem) => {
      setError(null);
      setChecked(new Set());
      setPendingName(item.filename);
      if (mode !== "live") {
        const demo = findDemoReport(item.id);
        if (!demo) {
          setPhase("failed");
          setError("这份报告暂时打不开，请稍后重试");
          return;
        }
        setReport(demo);
        setPhase("ready");
        setProgress(100);
        return;
      }
      setPhase("parsing");
      setProgress(20);
      try {
        const data = await getReport(item.id);
        if (!alive.current) return;
        setReport(data);
        setProgress(100);
        setPhase("ready");
      } catch {
        setPhase("failed");
        setError("这份报告暂时打不开，请稍后重试");
      }
    },
    [mode],
  );

  const openReportById = useCallback(
    async (id: string) => {
      setError(null);
      setChecked(new Set());
      if (mode !== "live") {
        const demo = findDemoReport(id);
        if (demo) {
          setReport(demo);
          setPhase("ready");
          setProgress(100);
        }
        return;
      }
      setPhase("parsing");
      setProgress(20);
      try {
        const data = await getReport(id);
        if (!alive.current) return;
        setReport(data);
        setProgress(100);
        setPhase("ready");
      } catch {
        setPhase("failed");
        setError("这份报告暂时打不开，请稍后重试");
      }
    },
    [mode],
  );

  const queryOpened = useRef(false);
  useEffect(() => {
    if (mode === "checking" || queryOpened.current) return;
    const id = new URLSearchParams(window.location.search).get("report");
    if (!id) return;
    queryOpened.current = true;
    void openReportById(id);
  }, [mode, openReportById]);

  const reset = useCallback(() => {
    clearTimers();
    if (window.location.search) {
      window.history.replaceState(null, "", "/reports");
    }
    setPhase("index");
    setReport(null);
    setError(null);
    setProgress(0);
    setChecked(new Set());
    setPendingName("");
    setCopied(false);
    void loadList();
  }, [clearTimers, loadList]);

  const toggleQuestion = (index: number) => {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const copyQuestions = async () => {
    if (!report) return;
    const text = report.questions_for_doctor
      .map((question, index) => `${index + 1}. ${question}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      track(window.setTimeout(() => setCopied(false), 1800));
    } catch {
      setError("复制失败，请手动选择问题文本");
    }
  };

  const counts = report
    ? {
        high: report.markers.filter((marker) => marker.status === "high").length,
        low: report.markers.filter((marker) => marker.status === "low").length,
        normal: report.markers.filter((marker) => marker.status === "normal").length,
        critical: report.markers.filter((marker) => marker.status === "critical").length,
      }
    : { high: 0, low: 0, normal: 0, critical: 0 };
  const abnormal = counts.high + counts.low + counts.critical;
  const latest = reports[0];

  const pagePadding = "px-4 sm:px-10 xl:px-16";

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label="上传报告文件"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = "";
        }}
      />

      <div className={cn("min-h-0 flex-1 overflow-y-auto", pagePadding)}>
        <Masthead label="Super-Doctor · 报告" tip="每项指标都标注参考范围与指南出处，可以逐项回看原文段落。" />

        {phase === "index" ? (
          <>
            <EditorialHero
              title={
                <>
                  把体检报告，
                  <br />
                  读成<em>人话</em>。
                </>
              }
              aside={
                latest ? (
                  <>
                    已解读 {reports.length} 份
                    <br />
                    最近 {formatDate(latest.created_at)}
                  </>
                ) : (
                  <>还没有报告</>
                )
              }
            />

            {error ? (
              <p role="alert" className="mt-4 text-[12.5px] text-ink">
                {error}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-x-14 pb-8 md:grid-cols-2">
              {reports.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void openReport(item)}
                  className="group flex items-start gap-5 border-b border-line py-5 text-left transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                >
                  <SectionNo>{String(index + 1).padStart(2, "0")}</SectionNo>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-[18px] font-bold leading-[1.4] text-ink group-hover:text-brand">
                      {item.filename.replace(/\.(pdf|txt|csv)$/i, "")}
                    </span>
                    <span className="mt-1 block text-[12.5px] leading-[1.7] text-muted">
                      {item.summary ? (
                        <span className="line-clamp-2">
                          {item.summary.split("。")[0]}。
                        </span>
                      ) : (
                        `${formatDate(item.created_at)} · ${item.marker_count} 项指标`
                      )}
                    </span>
                  </span>
                  <ArrowRight
                    className="mt-1 size-4 shrink-0 text-brand transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </button>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group flex items-start gap-5 border-b border-line py-5 text-left transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                <SectionNo>
                  {String(reports.length + 1).padStart(2, "0")}
                </SectionNo>
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <UploadCloud className="size-4 text-brand" aria-hidden />
                  <span className="font-serif text-[18px] font-bold leading-[1.4] text-ink group-hover:text-brand">
                    上传新报告
                  </span>
                </span>
                <Plus className="mt-1 size-4 shrink-0 text-brand" aria-hidden />
              </button>
            </div>

            {loadingList && reports.length === 0 ? (
              <div className="space-y-2 pb-8" aria-label="正在加载报告">
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            ) : null}
          </>
        ) : null}

        {phase === "uploading" || phase === "parsing" ? (
          <>
            <EditorialHero title={<>正在读这份报告。</>} />
            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>01</SectionNo>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[13px] text-ink">
                  <LoaderCircle className="size-3.5 animate-spin text-brand" aria-hidden />
                  <span className="truncate">{pendingName || "报告文件"}</span>
                  <span className="ml-auto tabular-nums text-brand">{progress}%</span>
                </div>
                <div
                  className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  aria-label="报告解析进度"
                >
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.max(progress, 4)}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-4 text-[12.5px] text-muted transition-colors hover:text-ink"
                >
                  取消并返回
                </button>
              </div>
            </section>
          </>
        ) : null}

        {phase === "failed" ? (
          <>
            <EditorialHero title={<>这份报告，暂时没读出来。</>} />
            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>01</SectionNo>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-[1.8] text-ink">
                  {error ?? "请确认文件清晰完整，或更换一份报告后重试。"}
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-[8px] bg-brand px-3 py-1.5 text-white transition-opacity hover:opacity-90"
                  >
                    重新上传
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-[8px] border border-line px-3 py-1.5 text-ink transition-colors hover:border-line-strong"
                  >
                    返回报告列表
                  </button>
                </div>
              </div>
            </section>
          </>
        ) : null}

        {phase === "ready" && report ? (
          <>
            <div className="flex items-center justify-between gap-3 pt-5">
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="size-3.5" aria-hidden />
                返回报告列表
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-[12.5px] text-brand transition-opacity hover:opacity-80"
              >
                <UploadCloud className="size-3.5" aria-hidden />
                上传新报告
              </button>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line py-6">
              <h1 className="max-w-[760px] break-words font-serif text-[clamp(26px,3vw,38px)] font-extrabold leading-[1.3] text-ink">
                {report.filename.replace(/\.(pdf|txt|csv)$/i, "")}
              </h1>
              <div className="text-right text-[12.5px] leading-[2] text-faint">
                {formatDate(report.created_at)}
                <br />
                {report.markers.length} 项指标 · {abnormal} 项待关注
              </div>
            </div>

            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>01</SectionNo>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-[18px] font-bold text-ink">解读摘要</h2>
                <p className="mt-2 max-w-[820px] font-serif text-[14px] leading-[1.9] text-ink">
                  {report.summary}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                  {(["critical", "high", "low", "normal"] as const).map((status) => {
                    const count =
                      status === "critical"
                        ? counts.critical
                        : status === "high"
                          ? counts.high
                          : status === "low"
                            ? counts.low
                            : counts.normal;
                    if (count === 0) return null;
                    const meta = MARKER_STATUS_META[status];
                    return (
                      <span
                        key={status}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium",
                          meta.className,
                        )}
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: meta.dot }}
                          aria-hidden
                        />
                        {count} 项{meta.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>02</SectionNo>
              <div className="min-w-0 flex-1">
                <h2 className="mb-3 font-serif text-[18px] font-bold text-ink">指标明细</h2>
                <MarkerTable markers={report.markers} />
              </div>
            </section>

            <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
              <section className="flex items-start gap-5 border-b border-line py-6">
                <SectionNo>03</SectionNo>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-serif text-[18px] font-bold text-ink">
                      问医生的问题
                    </h2>
                    <button
                      type="button"
                      onClick={() => void copyQuestions()}
                      className="inline-flex items-center gap-1 text-[12.5px] text-muted transition-colors hover:text-ink"
                    >
                      {copied ? (
                        <Check className="size-3 text-brand" aria-hidden />
                      ) : (
                        <ClipboardCopy className="size-3" aria-hidden />
                      )}
                      {copied ? "已复制" : "复制"}
                    </button>
                  </div>
                  <ul className="mt-3">
                    {report.questions_for_doctor.map((question, index) => {
                      const done = checked.has(index);
                      return (
                        <li key={question}>
                          <button
                            type="button"
                            onClick={() => toggleQuestion(index)}
                            aria-pressed={done}
                            className="flex w-full items-start gap-2.5 border-b border-dashed border-line py-2 text-left last:border-b-0"
                          >
                            <span
                              className={cn(
                                "mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full border",
                                done
                                  ? "border-brand bg-brand text-white"
                                  : "border-line-strong",
                              )}
                              aria-hidden
                            >
                              {done ? <Check className="size-2.5" /> : null}
                            </span>
                            <span
                              className={cn(
                                "text-[13px] leading-[1.7]",
                                done ? "text-faint line-through" : "text-muted",
                              )}
                            >
                              {question}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>

              <section className="flex items-start gap-5 border-b border-line py-6">
                <SectionNo>04</SectionNo>
                <div className="min-w-0 flex-1">
                  <h2 className="mb-3 font-serif text-[18px] font-bold text-ink">引用来源</h2>
                  {report.citations.length > 0 ? (
                    <div className="space-y-2">
                      {report.citations.map((citation, index) => (
                        <CitationCard
                          key={citation.id}
                          citation={citation}
                          index={index}
                          variant="report"
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12.5px] text-faint">这份解读没有引用指南段落。</p>
                  )}
                </div>
              </section>
            </div>

            {error ? (
              <p role="alert" className="py-3 text-[12.5px] text-ink">
                {error}
              </p>
            ) : null}

            <div className="flex items-center gap-2 pb-8 pt-4 text-[12.5px] text-faint">
              <FileText className="size-3.5" aria-hidden />
              {mode === "demo" ? "示例报告" : "报告已存入历史"}
            </div>
          </>
        ) : null}
      </div>

      <PageFooter className={pagePadding} right="引用：中文临床指南库" />
    </div>
  );
}
