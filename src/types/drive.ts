/// <reference types="@raycast/api" />

export type Preferences = {
  clientId: string;
  defaultUploadFolderId?: string;
};

export type DriveItemKind = "file" | "folder" | "shortcut";

export type DriveItem = {
  id: string;
  name: string;
  kind: DriveItemKind;
  mimeType: string;
  modifiedTime?: string;
  size?: number;
  iconLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  thumbnailLink?: string;
  parents?: string[];
  trashed?: boolean;
};

export type DriveSearchResult = {
  items: DriveItem[];
  nextPageToken?: string;
};

export type FavoriteFolder = {
  id: string;
  name: string;
  addedAt: string;
};

export type UploadJob = {
  localPath: string;
  fileName: string;
  folderId: string;
  folderName: string;
};

export type ApiErrorPayload = {
  code: string;
  message: string;
  status?: number;
  retryable?: boolean;
};
