# Google OAuth Setup & Troubleshooting

## Quick setup

1. [Google Cloud Console](https://console.cloud.google.com/) → create or select a project
2. **APIs & Services → Library** → enable **Google Drive API**
3. **APIs & Services → OAuth consent screen** → configure (External for public use)
4. Add scopes (see [PRD.md](./PRD.md#61-authentication))
5. Add your Google account under **Test users** (while app is in Testing)
6. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **iOS** (not Web, Desktop, or Android)
   - Name: anything (e.g. `Raycast Google Drive`)
   - Bundle ID: **`com.raycast`** (exact, no typos)
7. Copy the **Client ID** (ends with `.apps.googleusercontent.com`)
8. Raycast → **Google Drive extension → Preferences** → paste into **Google OAuth Client ID**
9. Run **Search Drive** → **Connect Google Account**

Official Raycast guide: [Getting a Google client ID](https://developers.raycast.com/utilities/oauth/getting-google-client-id)

---

## Error: `401 invalid_client` — "The OAuth client was not found"

This error appears **on Google's sign-in page** before Raycast receives a token. Google does not recognize the `client_id` in the auth request.

### Checklist (most common causes first)

| # | Check | Correct | Wrong |
| --- | --- | --- | --- |
| 1 | Credential type | **iOS** OAuth client | Web application, Desktop app, Android |
| 2 | Bundle ID | `com.raycast` | `com.raycast.app`, empty, or anything else |
| 3 | Value pasted in Raycast | **Client ID** | Client secret, API key, project number |
| 4 | Client ID format | `123456789-xxxx.apps.googleusercontent.com` | Truncated, extra spaces, quotes |
| 5 | Same GCP project | Client ID from project where consent screen + Drive API live | Client from a different/deleted project |
| 6 | Credential still exists | Visible under Credentials in console | Deleted or recreated (old ID invalid) |
| 7 | Testing mode | Your Google email listed as **Test user** | Email not added while app is in Testing |

### How to verify the Client ID

1. Open **Google Cloud Console → APIs & Services → Credentials**
2. Under **OAuth 2.0 Client IDs**, click your client
3. Confirm:
   - Type: **iOS**
   - Bundle ID: **com.raycast**
4. Copy **Client ID** again and re-paste into Raycast preferences
5. Restart `npm run dev` if developing locally

### What NOT to use

- **Web client** with redirect URIs — Raycast uses PKCE with an iOS client (`RedirectMethod.AppURI`)
- **Desktop app** client — not supported for Raycast Google OAuth
- **Service account** JSON — different auth model entirely
- **API key** — not used for user OAuth

---

## After fixing Client ID

1. Raycast → extension **Preferences** → update Client ID
2. If you previously failed auth, use **Logout** (Raycast OAuth preference) or disconnect and retry
3. Run **Search Drive** → **Connect Google Account** again
4. Do **not** save/reload extension files during the browser redirect (causes OAuth state mismatch)

---

## Scopes to add on consent screen

```
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
https://www.googleapis.com/auth/drive.readonly
https://www.googleapis.com/auth/drive.file
```

---

## Still failing?

Capture the `client_id` from the browser URL when Google shows the error:

```
https://accounts.google.com/...&client_id=YOUR_ID_HERE&...
```

Compare that value character-for-character with the Client ID in Google Cloud Console and Raycast preferences.
