/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Google OAuth Client ID - iOS OAuth client ID from Google Cloud Console (Bundle ID: com.raycast) */
  "clientId": string,
  /** Default Upload Folder ID - Optional Google Drive folder ID used as the default upload destination */
  "defaultUploadFolderId"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `search-drive` command */
  export type SearchDrive = ExtensionPreferences & {}
  /** Preferences accessible in the `upload-to-drive` command */
  export type UploadToDrive = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `search-drive` command */
  export type SearchDrive = {}
  /** Arguments passed to the `upload-to-drive` command */
  export type UploadToDrive = {}
}

