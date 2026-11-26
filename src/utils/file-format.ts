/** Format a byte count into a human-readable size label, or `""` when absent/invalid. */
export function formatFileSize(bytes?: number | string | null): string {
  if (bytes === undefined || bytes === null || bytes === "") return "";
  const num = typeof bytes === "string" ? Number(bytes) : bytes;
  if (!Number.isFinite(num) || num <= 0) return "";
  if (num < 1024) return `${Math.round(num)} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  if (num < 1024 * 1024 * 1024) {
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(num / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
