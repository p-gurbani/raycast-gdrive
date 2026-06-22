# Google Drive for Raycast

Search, preview, open, favorite, and upload Google Drive files and folders directly from Raycast.

## Commands

| Command | Description |
| --- | --- |
| **Search Drive** | Browse recent files, search by name, drill into folders, preview details, open in browser, manage favorite folders |
| **Upload to Drive** | Upload Finder selection to a favorite or default Drive folder |

## Setup (requires Google Cloud configuration)

> **Confirmation required:** Before connecting Google, create OAuth credentials in Google Cloud Console and add the Client ID in Raycast extension preferences.

1. Create a Google Cloud project and enable **Google Drive API**.
2. Configure the OAuth consent screen (External if publishing publicly).
3. Create an OAuth client:
   - Application type: **iOS**
   - Bundle ID: `com.raycast`
4. Copy the **Client ID** into Raycast → Extension Preferences → **Google OAuth Client ID**.
5. Run **Search Drive** and choose **Connect Google Account**.

See [Raycast: Getting a Google client ID](https://developers.raycast.com/utilities/oauth/getting-google-client-id) and `docs/PRD.md` for scope and verification guidance.

## Development

```bash
npm install
npm run dev
```

## Architecture

```
src/
├── commands/          # Raycast entry points (search, upload, favorites)
├── components/        # Reusable UI (List, Detail, auth gate)
├── hooks/             # Data-fetching and favorites state
├── lib/
│   ├── auth/          # Google OAuth (PKCE)
│   ├── drive/         # Drive API client + upload
│   └── storage/       # LocalStorage favorites
├── types/             # Shared TypeScript models
└── utils/             # Formatting helpers
```

## OAuth Scopes

- `drive.readonly` — search and browse Drive
- `drive.file` — upload into user-selected folders
- `userinfo.email`, `userinfo.profile` — account identity

## License

MIT
