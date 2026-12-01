export const REPORT_ACCEPT =
  ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";

export const REPORT_MAX_BYTES = 10 * 1024 * 1024;

/** The same line the backend returns when an image cannot be transcribed. */
export const IMAGE_REPORT_GUIDANCE =
  "图片报告暂不支持自动识别，请上传 PDF，或把关键数值直接粘贴到对话框。";

export function isImageReport(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".png") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    ["image/png", "image/jpeg"].includes(file.type)
  );
}

/** One validation shared by the report page and the inline composer upload. */
export function validateReportFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const allowed =
    name.endsWith(".pdf") ||
    name.endsWith(".png") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    ["application/pdf", "image/png", "image/jpeg"].includes(file.type);
  if (!allowed) {
    return "仅支持 PDF、PNG、JPG 格式";
  }
  if (file.size > REPORT_MAX_BYTES) {
    return "文件超过 10 MB，请压缩后重试";
  }
  return null;
}
