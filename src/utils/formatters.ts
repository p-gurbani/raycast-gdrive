import { DriveItem } from "../types/drive";

const GOOGLE_WORKSPACE_PREFIX = "application/vnd.google-apps.";

export function isFolder(item: DriveItem): boolean {
  return item.kind === "folder";
}

export function formatFileSize(bytes?: number): string | undefined {
  if (bytes === undefined || Number.isNaN(bytes)) {
    return undefined;
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatModifiedTime(iso?: string): string | undefined {
  if (!iso) {
    return undefined;
  }

  return new Date(iso).toLocaleString();
}

export function getDriveItemTypeLabel(item: DriveItem): string {
  if (isFolder(item)) {
    return "Folder";
  }

  if (item.mimeType.startsWith(GOOGLE_WORKSPACE_PREFIX)) {
    return item.mimeType.replace(GOOGLE_WORKSPACE_PREFIX, "Google ").replace(/^\w/, (c) => c.toUpperCase());
  }

  return item.mimeType.split("/").pop()?.toUpperCase() ?? "File";
}

export function getPreviewMarkdown(item: DriveItem): string | undefined {
  const previewSource = item.thumbnailLink ?? item.iconLink;

  if (!previewSource) {
    return undefined;
  }

  return `![Preview](${previewSource})`;
}
