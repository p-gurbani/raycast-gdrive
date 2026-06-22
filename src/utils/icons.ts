import { Icon, Image } from "@raycast/api";
import { DriveItem } from "../types/drive";
import { isFolder } from "./formatters";

export function getDriveItemIcon(item: DriveItem): Image.ImageLike {
  if (item.iconLink) {
    return { source: item.iconLink };
  }

  if (isFolder(item)) {
    return Icon.Folder;
  }

  if (item.mimeType === "application/vnd.google-apps.document") {
    return Icon.BlankDocument;
  }

  if (item.mimeType === "application/vnd.google-apps.spreadsheet") {
    return Icon.BarChart;
  }

  if (item.mimeType === "application/vnd.google-apps.presentation") {
    return Icon.Monitor;
  }

  if (item.mimeType.startsWith("image/")) {
    return Icon.Image;
  }

  if (item.mimeType === "application/pdf") {
    return Icon.Text;
  }

  return Icon.Document;
}
