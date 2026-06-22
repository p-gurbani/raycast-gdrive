import { useState } from "react";
import { Action, ActionPanel, Icon, List } from "@raycast/api";
import { useNavigation } from "@raycast/api";
import { useDriveFiles } from "../hooks/useDriveFiles";
import { DriveItem } from "../types/drive";

type FolderPickerProps = {
  onSelect: (folder: DriveItem) => void;
  title?: string;
};

export function FolderPicker({ onSelect, title = "Choose Destination Folder" }: FolderPickerProps) {
  const { pop } = useNavigation();
  const [searchText, setSearchText] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>();
  const [currentFolderName, setCurrentFolderName] = useState<string | undefined>();
  const { items, isLoading, isInitialLoading, error, reload } = useDriveFiles(searchText, {
    parentId: currentFolderId,
    foldersOnly: true,
  });

  const handleSelect = (folder: DriveItem) => {
    onSelect(folder);
    pop();
  };

  const handleOpenFolder = (folder: DriveItem) => {
    setCurrentFolderId(folder.id);
    setCurrentFolderName(folder.name);
    setSearchText("");
  };

  const handleGoBack = () => {
    setCurrentFolderId(undefined);
    setCurrentFolderName(undefined);
    setSearchText("");
  };

  const handleSelectCurrent = () => {
    if (!currentFolderId || !currentFolderName) {
      return;
    }

    handleSelect({
      id: currentFolderId,
      name: currentFolderName,
      kind: "folder",
      mimeType: "application/vnd.google-apps.folder",
    });
  };

  const showEmptyView = Boolean(error) || (!isLoading && items.length === 0);

  return (
    <List
      isLoading={isLoading}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder={currentFolderId ? `Search in ${currentFolderName ?? "folder"}...` : "Search folders..."}
      navigationTitle={currentFolderName ?? title}
      throttle
    >
      {showEmptyView && (
        <List.EmptyView
          icon={error ? Icon.ExclamationMark : isInitialLoading ? Icon.CircleProgress : Icon.Folder}
          title={
            error
              ? "Could not load folders"
              : isInitialLoading
                ? "Loading folders..."
                : searchText
                  ? "No matching folders"
                  : "No folders found"
          }
          description={
            error ?? (searchText ? `No results for "${searchText.trim()}".` : "This folder has no subfolders.")
          }
          actions={
            error ? (
              <ActionPanel>
                <Action title="Try Again" icon={Icon.ArrowClockwise} onAction={reload} />
              </ActionPanel>
            ) : undefined
          }
        />
      )}

      {currentFolderId && (
        <List.Section title="Current Folder">
          <List.Item
            title={currentFolderName ?? "Current folder"}
            subtitle="Upload into this folder"
            icon={Icon.Folder}
            actions={
              <ActionPanel>
                <Action title="Select This Folder" icon={Icon.Checkmark} onAction={handleSelectCurrent} />
                <Action title="Go to My Drive Root" icon={Icon.ArrowLeft} onAction={handleGoBack} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      <List.Section title={currentFolderId ? "Subfolders" : "My Drive Folders"}>
        {items.map((folder) => (
          <List.Item
            key={folder.id}
            title={folder.name}
            icon={Icon.Folder}
            actions={
              <ActionPanel>
                <Action title="Select as Destination" icon={Icon.Checkmark} onAction={() => handleSelect(folder)} />
                <Action title="Open Folder" icon={Icon.ArrowRight} onAction={() => handleOpenFolder(folder)} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
