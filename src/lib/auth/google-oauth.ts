import { getPreferenceValues } from "@raycast/api";
import { OAuth } from "@raycast/api";
import { Preferences } from "../../types/drive";

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

export const GOOGLE_DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/drive.file",
].join(" ");

function getClientId(): string {
  const { clientId } = getPreferenceValues<Preferences>();
  if (!clientId?.trim()) {
    throw new Error("Google OAuth Client ID is required. Configure it in extension preferences.");
  }
  return clientId.trim();
}

export const googleOAuthClient = new OAuth.PKCEClient({
  redirectMethod: OAuth.RedirectMethod.AppURI,
  providerName: "Google",
  providerIcon: "google-logo.png",
  providerId: "google",
  description: "Connect your Google account to search and upload Drive files.",
});

async function fetchTokens(
  authRequest: OAuth.AuthorizationRequest,
  authorizationCode: string,
): Promise<OAuth.TokenResponse> {
  const params = new URLSearchParams();
  params.append("client_id", getClientId());
  params.append("code", authorizationCode);
  params.append("verifier", authRequest.codeVerifier);
  params.append("grant_type", "authorization_code");
  params.append("redirect_uri", authRequest.redirectURI);

  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, { method: "POST", body: params });
  if (!response.ok) {
    const details = await response.text();
    console.error("Google token exchange failed:", details);
    throw new Error("Failed to connect Google account.");
  }

  return (await response.json()) as OAuth.TokenResponse;
}

async function refreshTokens(refreshToken: string): Promise<OAuth.TokenResponse> {
  const params = new URLSearchParams();
  params.append("client_id", getClientId());
  params.append("refresh_token", refreshToken);
  params.append("grant_type", "refresh_token");

  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, { method: "POST", body: params });
  if (!response.ok) {
    const details = await response.text();
    console.error("Google token refresh failed:", details);
    throw new Error("Google session expired. Sign in again.");
  }

  const tokenResponse = (await response.json()) as OAuth.TokenResponse;
  tokenResponse.refresh_token = tokenResponse.refresh_token ?? refreshToken;
  return tokenResponse;
}

export async function authorizeGoogle(): Promise<void> {
  const tokenSet = await googleOAuthClient.getTokens();
  if (tokenSet?.accessToken) {
    if (tokenSet.refreshToken && tokenSet.isExpired()) {
      await googleOAuthClient.setTokens(await refreshTokens(tokenSet.refreshToken));
    }
    return;
  }

  const authRequest = await googleOAuthClient.authorizationRequest({
    endpoint: GOOGLE_AUTH_ENDPOINT,
    clientId: getClientId(),
    scope: GOOGLE_DRIVE_SCOPES,
    extraParameters: {
      access_type: "offline",
      prompt: "consent",
    },
  });

  const { authorizationCode } = await googleOAuthClient.authorize(authRequest);
  await googleOAuthClient.setTokens(await fetchTokens(authRequest, authorizationCode));
}

export async function getAccessToken(): Promise<string> {
  await authorizeGoogle();
  const tokenSet = await googleOAuthClient.getTokens();
  if (!tokenSet?.accessToken) {
    throw new Error("Google account is not connected.");
  }
  return tokenSet.accessToken;
}

export async function isGoogleAuthorized(): Promise<boolean> {
  const tokenSet = await googleOAuthClient.getTokens();
  return Boolean(tokenSet?.accessToken);
}
