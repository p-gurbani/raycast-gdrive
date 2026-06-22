import { Action, ActionPanel, Icon, List, openExtensionPreferences, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { authorizeGoogle } from "../lib/auth/google-oauth";
import { toUserFacingMessage } from "../lib/errors";

type AuthenticationRequiredProps = {
  onAuthorized?: () => void;
};

export function AuthenticationRequired({ onAuthorized }: AuthenticationRequiredProps) {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);

    try {
      await authorizeGoogle();
      onAuthorized?.();
      await showToast({ style: Toast.Style.Success, title: "Connected to Google Drive" });
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Connection failed",
        message: toUserFacingMessage(error),
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <List isLoading={isConnecting} navigationTitle="Google Drive">
      <List.EmptyView
        icon={Icon.Key}
        title={isConnecting ? "Connecting to Google..." : "Connect Google Drive"}
        description={
          isConnecting
            ? "Complete sign-in in your browser, then return to Raycast."
            : "Sign in with Google to search files, manage favorites, and upload from Finder."
        }
        actions={
          <ActionPanel>
            <Action
              title={isConnecting ? "Connecting…" : "Connect Google Account"}
              icon={Icon.Key}
              onAction={handleConnect}
            />
            <Action
              title="Open Extension Preferences"
              icon={Icon.Gear}
              onAction={openExtensionPreferences}
              shortcut={{ modifiers: ["cmd"], key: "," }}
            />
          </ActionPanel>
        }
      />
    </List>
  );
}
