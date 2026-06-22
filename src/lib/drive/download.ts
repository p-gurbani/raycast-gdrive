import { writeFile } from "fs/promises";
import { homedir } from "os";
import { join } from "path";
import { DriveItem } from "../../types/drive";
import { parseDriveError } from "../errors";
import { getAccessToken } from "../auth/google-oauth";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";

const EXPORT_MIME_TYPES: Record<string, string> = {
  "application/vnd.google-apps.document": "application/pdf",
  "application/vnd.google-apps.spreadsheet": "application/pdf",
  "application/vnd.google-apps.presentation": "application/pdf",
  "application/vnd.google-apps.drawing": "application/pdf",
};

export async function downloadDriveItem(item: DriveItem): Promise<string> {
  if (item.kind === "folder") {
    throw new Error("Folders cannot be downloaded.");
  }

  const accessToken = await getAccessToken();
  const exportMime = EXPORT_MIME_TYPES[item.mimeType];
  let fileName = item.name;

  const url = exportMime
    ? `${DRIVE_API_BASE}/files/${item.id}/export?mimeType=${encodeURIComponent(exportMime)}`
    : `${DRIVE_API_BASE}/files/${item.id}?alt=media`;

  if (exportMime && !fileName.toLowerCase().endsWith(".pdf")) {
    fileName = `${fileName}.pdf`;
  }

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw await parseDriveError(response);
  }

  const filePath = join(homedir(), "Downloads", fileName);
  await writeFile(filePath, Buffer.from(await response.arrayBuffer()));

  return filePath;
}
