import { createReadStream } from "fs";
import { basename } from "path";
import { getAccessToken } from "../auth/google-oauth";
import { parseDriveError } from "../errors";
import { DriveItem } from "../../types/drive";
import { mapDriveItem } from "./client";

const DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3/files";

type UploadParams = {
  localPath: string;
  folderId: string;
  fileName?: string;
};

export async function uploadLocalFile(params: UploadParams): Promise<DriveItem> {
  const fileName = params.fileName ?? basename(params.localPath);
  const accessToken = await getAccessToken();

  const metadata = {
    name: fileName,
    parents: [params.folderId],
  };

  const boundary = `raycast_gdrive_${Date.now()}`;
  const metadataPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`;
  const fileStream = createReadStream(params.localPath);
  const fileHeader = `--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`;
  const closing = `\r\n--${boundary}--`;

  const chunks: Buffer[] = [Buffer.from(metadataPart), Buffer.from(fileHeader)];

  for await (const chunk of fileStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  chunks.push(Buffer.from(closing));
  const body = Buffer.concat(chunks);

  const response = await fetch(
    `${DRIVE_UPLOAD_BASE}?uploadType=multipart&fields=id,name,mimeType,webViewLink,modifiedTime,size`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
        "Content-Length": String(body.length),
      },
      body,
    },
  );

  if (!response.ok) {
    throw await parseDriveError(response);
  }

  const json = (await response.json()) as Record<string, unknown>;
  return mapDriveItem(json);
}

export async function uploadLocalFiles(localPaths: string[], folderId: string): Promise<DriveItem[]> {
  const uploads = localPaths.map((localPath) => uploadLocalFile({ localPath, folderId }));
  return Promise.all(uploads);
}
