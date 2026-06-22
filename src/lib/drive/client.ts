import { Cache } from "@raycast/api";
import { DriveItem, DriveSearchResult } from "../../types/drive";
import { parseDriveError } from "../errors";
import { getAccessToken } from "../auth/google-oauth";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const DEFAULT_FIELDS =
  "nextPageToken,files(id,name,mimeType,modifiedTime,size,iconLink,webViewLink,webContentLink,thumbnailLink,parents,trashed)";

export const driveCache = new Cache({ namespace: "google-drive" });

const FOLDER_MIME = "application/vnd.google-apps.folder";
const SHORTCUT_MIME = "application/vnd.google-apps.shortcut";

export function mapDriveItem(raw: Record<string, unknown>): DriveItem {
  const mimeType = String(raw.mimeType ?? "");
  const kind = mimeType === FOLDER_MIME ? "folder" : mimeType === SHORTCUT_MIME ? "shortcut" : "file";

  return {
    id: String(raw.id),
    name: String(raw.name),
    kind,
    mimeType,
    modifiedTime: raw.modifiedTime ? String(raw.modifiedTime) : undefined,
    size: typeof raw.size === "string" ? Number(raw.size) : undefined,
    iconLink: raw.iconLink ? String(raw.iconLink) : undefined,
    webViewLink: raw.webViewLink ? String(raw.webViewLink) : undefined,
    webContentLink: raw.webContentLink ? String(raw.webContentLink) : undefined,
    thumbnailLink: raw.thumbnailLink ? String(raw.thumbnailLink) : undefined,
    parents: Array.isArray(raw.parents) ? raw.parents.map(String) : undefined,
    trashed: Boolean(raw.trashed),
  };
}

async function driveFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const accessToken = await getAccessToken();
  const response = await fetch(`${DRIVE_API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw await parseDriveError(response);
  }

  return (await response.json()) as T;
}

export async function searchDrive(params: {
  query?: string;
  parentId?: string;
  pageToken?: string;
  pageSize?: number;
  foldersOnly?: boolean;
}): Promise<DriveSearchResult> {
  const qParts = ["trashed = false"];
  if (params.foldersOnly) {
    qParts.push(`mimeType = '${FOLDER_MIME}'`);
  }
  if (params.parentId) {
    qParts.push(`'${params.parentId}' in parents`);
  } else if (params.foldersOnly && !params.query?.trim()) {
    qParts.push("'root' in parents");
  }
  if (params.query?.trim()) {
    const escaped = params.query.trim().replace(/'/g, "\\'");
    qParts.push(`name contains '${escaped}'`);
  }

  const searchParams = new URLSearchParams();
  searchParams.set("q", qParts.join(" and "));
  searchParams.set("fields", DEFAULT_FIELDS);
  searchParams.set("orderBy", "folder,name");
  searchParams.set("pageSize", String(params.pageSize ?? 50));
  searchParams.set("supportsAllDrives", "true");
  searchParams.set("includeItemsFromAllDrives", "true");
  if (params.pageToken) {
    searchParams.set("pageToken", params.pageToken);
  }

  const json = await driveFetch<{ files?: Record<string, unknown>[]; nextPageToken?: string }>(
    `/files?${searchParams.toString()}`,
  );

  return {
    items: (json.files ?? []).map(mapDriveItem),
    nextPageToken: json.nextPageToken,
  };
}

export async function getDriveItem(fileId: string): Promise<DriveItem> {
  const searchParams = new URLSearchParams();
  searchParams.set("fields", DEFAULT_FIELDS.replace("nextPageToken,", ""));

  const json = await driveFetch<Record<string, unknown>>(`/files/${fileId}?${searchParams.toString()}`);
  return mapDriveItem(json);
}

export async function trashDriveItem(fileId: string): Promise<void> {
  await driveFetch(`/files/${fileId}`, {
    method: "PATCH",
    body: JSON.stringify({ trashed: true }),
  });
}

export async function listRecentDriveItems(pageSize = 25): Promise<DriveSearchResult> {
  const searchParams = new URLSearchParams();
  searchParams.set("q", "trashed = false");
  searchParams.set("fields", DEFAULT_FIELDS);
  searchParams.set("orderBy", "viewedByMeTime desc");
  searchParams.set("pageSize", String(pageSize));
  searchParams.set("supportsAllDrives", "true");
  searchParams.set("includeItemsFromAllDrives", "true");

  const json = await driveFetch<{ files?: Record<string, unknown>[]; nextPageToken?: string }>(
    `/files?${searchParams.toString()}`,
  );

  return {
    items: (json.files ?? []).map(mapDriveItem),
    nextPageToken: json.nextPageToken,
  };
}
