# Product Requirements Document: Google Drive for Raycast

**Document version:** 1.0  
**Last updated:** 2026-06-23  
**Status:** Draft — scaffold / MVP specification  
**Owner:** Product Engineering  

---

## 1. Executive Summary

Google Drive for Raycast is a macOS productivity extension that brings Google Drive into the Raycast command palette. Users can **search**, **browse**, **preview**, and **open** Drive files and folders without leaving Raycast, **pin favorite folders** for fast access, and **upload Finder selections** into chosen Drive destinations.

The extension targets knowledge workers and power users who live in Raycast and need low-friction access to cloud files during daily workflows.

---

## 2. Problem Statement

Today, accessing Google Drive from macOS typically requires:

- Switching to a browser or the Drive desktop app
- Navigating nested folder hierarchies manually
- Context-switching when uploading files from Finder

Raycast users expect keyboard-first, instant search across their tools. There is no first-party Raycast integration that unifies Drive search, preview, favorites, and Finder-to-Drive upload in one cohesive experience.

---

## 3. Goals & Success Metrics

### 3.1 Goals

| ID | Goal |
| --- | --- |
| G1 | Enable sub-second perceived search for recently used Drive items |
| G2 | Reduce steps to open a Drive file from Raycast to ≤ 2 actions |
| G3 | Allow users to pin and jump to frequently used folders |
| G4 | Support uploading Finder selections to a chosen Drive folder |
| G5 | Follow Raycast and Google OAuth best practices for store readiness |

### 3.2 Success Metrics (post-launch)

| Metric | Target |
| --- | --- |
| Median time-to-open (search → browser) | < 3 seconds |
| Weekly active commands per user | ≥ 5 |
| OAuth completion rate | ≥ 85% |
| Upload success rate | ≥ 95% |
| Crash-free sessions | ≥ 99.5% |

---

## 4. User Personas

### 4.1 Power User (Primary)

- Uses Raycast 20+ times/day
- Stores project docs, decks, and assets in Google Drive
- Wants keyboard navigation and minimal mouse usage

### 4.2 Team Lead (Secondary)

- Shares folders with team members
- Needs quick access to shared drives and favorite project folders
- Occasionally uploads local exports to shared folders

### 4.3 Individual Contributor (Tertiary)

- Mostly searches recent files and opens links
- Uses favorites sparingly
- May upload screenshots or exports from Finder

---

## 5. Scope

### 5.1 In Scope (MVP)

- Google OAuth sign-in via Raycast PKCE
- **Search Drive** command
  - Recent files on empty search
  - Full-text name search (Drive query API)
  - Folder navigation (drill-down)
  - File detail preview (markdown + metadata)
  - Open in browser / copy link
- **Favorite folders**
  - Add/remove from Search Drive
  - Dedicated Manage Favorites command
  - Favorites section in Search Drive root
- **Upload to Drive** command
  - Read Finder selection via `getSelectedFinderItems`
  - Choose destination from favorites or default preference
  - Multipart upload for files
- Local persistence for favorites (`LocalStorage`)
- API response caching for list operations (`Cache`)
- Extension preferences: OAuth Client ID, optional default upload folder ID

### 5.2 Out of Scope (MVP)

- Shared drive administration
- In-app file editing or Google Workspace live preview
- Trash / restore operations
- Real-time collaboration presence
- Team/enterprise admin policies (beyond Google account permissions)
- Resumable uploads for very large files (> 100 MB)
- macOS Quick Look native preview integration

### 5.3 Future Considerations (V2+)

- Google Picker for folder selection (narrower OAuth scope option)
- Shared drives filter and pinning
- Upload progress per file with cancel
- Quick Look preview for supported MIME types
- Raycast AI: summarize document from Drive link
- Menu bar command for recent uploads
- Org-wide default upload folder via managed preferences

---

## 6. Functional Requirements

### 6.1 Authentication

| ID | Requirement | Priority |
| --- | --- | --- |
| AUTH-1 | Extension uses Raycast `OAuth.PKCEClient` with Google iOS client (`com.raycast`) | P0 |
| AUTH-2 | Client ID configured via extension preferences (never hardcoded) | P0 |
| AUTH-3 | Access token refresh handled automatically | P0 |
| AUTH-4 | Unauthenticated state shows connect prompt with link to preferences | P0 |
| AUTH-5 | Logout available via Raycast OAuth preference UI | P1 |

**OAuth scopes (MVP):**

```
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
https://www.googleapis.com/auth/drive.readonly
https://www.googleapis.com/auth/drive.file
```

> **Note:** `drive.readonly` is a restricted scope and requires Google OAuth verification for public release. `drive.file` is non-sensitive and supports uploads to user-granted folders. See §10 Compliance.

### 6.2 Search & Browse

| ID | Requirement | Priority |
| --- | --- | --- |
| SRCH-1 | Empty search shows recently viewed files (ordered by `viewedByMeTime`) | P0 |
| SRCH-2 | Typing filters by file/folder name (`name contains`) | P0 |
| SRCH-3 | Folders sort before files within results | P1 |
| SRCH-4 | Enter/open on folder navigates into folder (breadcrumb via navigation stack) | P0 |
| SRCH-5 | Enter/open on file shows Detail preview | P0 |
| SRCH-6 | Actions: Open in Browser, Copy Link | P0 |
| SRCH-7 | Exclude trashed items (`trashed = false`) | P0 |
| SRCH-8 | Support shared drives (`supportsAllDrives`, `includeItemsFromAllDrives`) | P1 |

### 6.3 Favorites

| ID | Requirement | Priority |
| --- | --- | --- |
| FAV-1 | User can add/remove folder favorites from Search Drive | P0 |
| FAV-2 | Favorites persist across sessions (LocalStorage) | P0 |
| FAV-3 | Favorites appear in dedicated section at Search Drive root | P0 |
| FAV-4 | Manage Favorites command lists and removes entries | P0 |
| FAV-5 | Favorite metadata: id, name, addedAt | P1 |

### 6.4 Upload

| ID | Requirement | Priority |
| --- | --- | --- |
| UPL-1 | Command reads current Finder selection | P0 |
| UPL-2 | User selects destination folder (favorite or default preference) | P0 |
| UPL-3 | Upload uses Drive multipart API | P0 |
| UPL-4 | Toast feedback: in-progress, success, failure | P0 |
| UPL-5 | Graceful error when Finder is not frontmost | P0 |
| UPL-6 | Support multiple selected files in one action | P1 |

### 6.5 Preferences

| ID | Requirement | Priority |
| --- | --- | --- |
| PREF-1 | Google OAuth Client ID (password field, required) | P0 |
| PREF-2 | Default Upload Folder ID (optional text field) | P1 |

---

## 7. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| **Performance** | Initial list render < 500 ms after token available; search debounced (throttle) |
| **Reliability** | Retryable errors (5xx, 429) surfaced with actionable message |
| **Security** | No client secrets in extension; tokens stored via Raycast OAuth |
| **Privacy** | No telemetry of file contents; only metadata sent to Google APIs |
| **Maintainability** | Layered architecture: commands → hooks/components → lib → types |
| **Accessibility** | Raycast native List/Detail keyboard navigation |
| **Compatibility** | Raycast API ^1.103; macOS versions supported by current Raycast |

---

## 8. User Flows

### 8.1 First-time setup

```mermaid
sequenceDiagram
  participant User
  participant Raycast
  participant Extension
  participant Google

  User->>Raycast: Open Search Drive
  Extension->>User: Show Connect Google Account
  User->>Extension: Connect
  Extension->>Google: OAuth PKCE authorize
  Google->>User: Consent screen (browser)
  Google->>Extension: Authorization code
  Extension->>Google: Token exchange
  Extension->>User: Drive file list
```

### 8.2 Search and open file

1. User opens **Search Drive**
2. Types query or browses recent items
3. Selects file → Detail preview
4. Action: **Open in Browser** or **Copy Link**

### 8.3 Upload from Finder

1. User selects file(s) in Finder
2. Opens **Upload to Drive**
3. Chooses destination folder (favorite or default)
4. Confirms upload → toast with result

### 8.4 Manage favorites

1. User opens **Search Drive**, navigates to folder
2. Action: **Add to Favorites**
3. Folder appears in Favorites section and in **Manage Favorites**

---

## 9. Technical Architecture

### 9.1 Layered structure

```
┌─────────────────────────────────────────┐
│  Commands (Raycast entry points)        │
│  search-drive | upload-to-drive | ...   │
├─────────────────────────────────────────┤
│  UI Layer (components + hooks)          │
│  DriveItemList, DriveItemDetail, hooks  │
├─────────────────────────────────────────┤
│  Domain / Services (lib)                │
│  auth | drive client | upload | storage │
├─────────────────────────────────────────┤
│  Types & Utils                          │
└─────────────────────────────────────────┘
         │
         ▼
   Google Drive API v3
   Google OAuth 2.0 (PKCE)
```

### 9.2 Key modules

| Module | Responsibility |
| --- | --- |
| `lib/auth/google-oauth.ts` | PKCE client, authorize, token refresh |
| `lib/drive/client.ts` | Search, list recent, get item metadata |
| `lib/drive/upload.ts` | Multipart upload from local paths |
| `lib/storage/favorites.ts` | Favorite folder CRUD in LocalStorage |
| `lib/errors.ts` | Normalized API errors |

### 9.3 Data models

**DriveItem:** id, name, kind, mimeType, modifiedTime, size, links, parents  

**FavoriteFolder:** id, name, addedAt  

### 9.4 External APIs

- `GET /drive/v3/files` — search, list, metadata
- `POST /upload/drive/v3/files?uploadType=multipart` — create/upload
- `POST https://oauth2.googleapis.com/token` — token exchange/refresh

---

## 10. Compliance & OAuth Verification

| Scope | Sensitivity | MVP usage |
| --- | --- | --- |
| `drive.readonly` | Restricted | Search/browse all accessible Drive files |
| `drive.file` | Non-sensitive | Upload to user-selected folders |
| `userinfo.*` | Non-sensitive | Account display / session |

**Store publication checklist:**

1. Google Cloud OAuth consent screen configured (External)
2. Privacy policy and terms linked (Raycast store requirements)
3. OAuth verification submitted for restricted scopes
4. Test users removed after verification
5. Raycast extension store review

---

## 11. Error Handling

| Scenario | User-facing behavior |
| --- | --- |
| Not authenticated | Connect prompt |
| Missing Client ID | Preferences link + message |
| Google API 401 | Prompt re-authentication |
| Google API 403 | Permission denied message |
| Google API 429/5xx | Retry suggestion |
| No Finder selection | Instruction to select files first |
| Upload failure | Toast with API error message |

---

## 12. Testing Plan

### 12.1 Manual test cases

- [ ] OAuth connect, disconnect, reconnect
- [ ] Search by partial filename
- [ ] Navigate into folder and back (navigation stack)
- [ ] Open file in browser
- [ ] Add/remove favorite folder
- [ ] Upload single file from Finder to favorite folder
- [ ] Upload with no Finder selection (error)
- [ ] Token refresh after expiry

### 12.2 Regression

- [ ] Extension builds (`npm run build`)
- [ ] Lint passes (`npm run lint`)
- [ ] Preferences validation (missing client ID)

---

## 13. Milestones

| Phase | Deliverables | Target |
| --- | --- | --- |
| **M0 — Scaffold** | Project structure, PRD, stub commands, OAuth module | Current |
| **M1 — MVP** | Working search, favorites, upload, error handling | +2 weeks |
| **M2 — Polish** | Breadcrumbs, shared drives UX, upload progress | +2 weeks |
| **M3 — Store** | OAuth verification, store listing, docs | +4 weeks |

---

## 14. Open Questions

1. Should MVP use `drive.metadata.readonly` + Google Picker instead of `drive.readonly` to simplify verification?
2. Do we need folder upload (recursive) in MVP or files-only?
3. Should default upload folder be picked via in-extension folder browser vs. raw folder ID preference?
4. Is a private/org Raycast store distribution required before public store?

---

## 15. References

- [Raycast OAuth — Google client ID](https://developers.raycast.com/utilities/oauth/getting-google-client-id)
- [Google Drive API — Choose scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Raycast API — OAuth PKCE](https://developers.raycast.com/api-reference/oauth)
- [Raycast extension example — Google OAuth](https://github.com/raycast/extensions/blob/main/examples/api-examples/src/oauth/google.tsx)
- Project skill: `.cursor/skills/raycast-extensions/SKILL.md`
