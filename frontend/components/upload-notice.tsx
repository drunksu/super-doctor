"use client";

import { CircleAlert, FileText, LoaderCircle, X } from "lucide-react";
import Link from "next/link";

export type ReportUploadPhase = "uploading" | "parsing" | "ready" | "error";

export type ReportUploadState = {
  filename: string;
  phase: ReportUploadPhase;
  progress?: number;
  reportId?: string;
  message?: string;
};

/** One lightweight line in the conversation, not a modal or a toast stack. */
export function UploadNotice({
  upload,
  onDismiss,
}: {
  upload: ReportUploadState | null;
  onDismiss: () => void;
}) {
  if (!upload) return null;

  const busy = upload.phase === "uploading" || upload.phase === "parsing";
  const dismissable = !busy;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-2 flex items-center gap-2 rounded-[10px] border border-line bg-surface px-3 py-2 text-[12.5px] text-muted"
    >
      {busy ? (
        <LoaderCircle className="size-3.5 shrink-0 animate-spin text-brand" aria-hidden />
      ) : upload.phase === "ready" ? (
        <FileText className="size-3.5 shrink-0 text-brand" aria-hidden />
      ) : (
        <CircleAlert className="size-3.5 shrink-0 text-muted" aria-hidden />
      )}

      <span className="min-w-0 flex-1 truncate text-ink">
        {upload.phase === "uploading"
          ? `已接收 ${upload.filename}`
          : upload.phase === "parsing"
            ? `正在解析 ${upload.filename}`
            : upload.phase === "ready"
              ? `报告已解读 · ${upload.filename}`
              : (upload.message ?? "上传失败，请稍后重试")}
      </span>

      {upload.phase === "parsing" && typeof upload.progress === "number" ? (
        <span className="shrink-0 tabular-nums text-faint">{upload.progress}%</span>
      ) : null}

      {upload.phase === "ready" && upload.reportId ? (
        <Link
          href={`/reports?report=${encodeURIComponent(upload.reportId)}`}
          className="shrink-0 font-medium text-brand transition-opacity hover:opacity-80"
        >
          查看报告
        </Link>
      ) : null}

      {dismissable ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="关闭上传提示"
          className="grid size-4 shrink-0 place-items-center rounded-full text-faint hover:text-ink"
        >
          <X className="size-3" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
