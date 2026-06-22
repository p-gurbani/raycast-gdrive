import { Action, ActionPanel, Icon, List, showInFinder, showToast, Toast } from "@raycast/api";
import { DriveItem, FavoriteFolder } from "../types/drive";
import { trashDriveItem } from "../lib/drive/client";
import { downloadDriveItem } from "../lib/drive/download";
import { toUserFacingMessage } from "../lib/errors";
import {
  formatFileSize,
  formatModifiedTime,
  getDriveItemTypeLabel,
  getPreviewMarkdown,
  isFolder,
} from "../utils/formatters";
import { getDriveItemIcon } from "../utils/icons";

type DriveItemListProps = {
  items: DriveItem[];
  isLoading: boolean;
  isInitialLoading?: boolean;
  error?: string;
  searchText: string;
  onSearchTextChange: (value: string) => void;
  favorites?: FavoriteFolder[];
  currentFolderId?: string;
  currentFolderName?: string;
  onOpenFolder: (item: DriveItem) => void;
  onToggleFavorite: (item: DriveItem) => void;
  isFavorite: (folderId: string) => boolean;
  onReload: () => void;
};

function DriveItemDetailPanel({ item, isLoading }: { item: DriveItem; isLoading?: boolean }) {
  const previewMarkdown = getPreviewMarkdown(item);

  return (
    <List.Item.Detail
      isLoading={isLoading}
      markdown={previewMarkdown}
      metadata={
        <List.Item.Detail.Metadata>
          <List.Item.Detail.Metadata.Label title={item.name} />
          <List.Item.Detail.Metadata.Separator />
          <List.Item.Detail.Metadata.Label title="Type" text={getDriveItemTypeLabel(item)} />
          {item.modifiedTime && (
            <List.Item.Detail.Metadata.Label title="Modified" text={formatModifiedTime(item.modifiedTime)!} />
          )}
          {item.size !== undefined && (
            <List.Item.Detail.Metadata.Label title="Size" text={formatFileSize(item.size)!} />
          )}
          {item.webViewLink && (
            <List.Item.Detail.Metadata.Link
              title="Open in Browser"
              text="View in Google Drive"
              target={item.webViewLink}
            />
          )}
        </List.Item.Detail.Metadata>
      }
    />
  );
}

function buildItemActions(
  item: DriveItem,
  options: {
    onOpenFolder: (item: DriveItem) => void;
    onToggleFavorite: (item: DriveItem) => void;
    isFavorite: (folderId: string) => boolean;
    onReload: () => void;
  },
) {
  const { onOpenFolder, onToggleFavorite, isFavorite, onReload } = options;
  const fileUrl = item.webViewLink ?? `https://drive.google.com/file/d/${item.id}/view`;

  const handleDownload = async () => {
    const toast = await showToast({ style: Toast.Style.Animated, title: "Downloading...", message: item.name });

    try {
      const filePath = await downloadDriveItem(item);
      toast.style = Toast.Style.Success;
      toast.title = "Download complete";
      toast.message = item.name;
      await showInFinder(filePath);
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Download failed";
      toast.message = toUserFacingMessage(error);
    }
  };

  const handleTrash = async () => {
    const toast = await showToast({ style: Toast.Style.Animated, title: "Moving to trash...", message: item.name });

    try {
      await trashDriveItem(item.id);
      toast.style = Toast.Style.Success;
      toast.title = "Moved to trash";
      toast.message = item.name;
      onReload();
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Failed to move to trash";
      toast.message = toUserFacingMessage(error);
    }
  };

  return (
    <ActionPanel>
      {isFolder(item) ? (
        <Action title="Open Folder" icon={Icon.ArrowRight} onAction={() => onOpenFolder(item)} />
      ) : (
        <>
          <Action.OpenInBrowser url={fileUrl} />
          <Action title="Download" icon={Icon.Download} onAction={handleDownload} />
        </>
      )}
      {!isFolder(item) && (
        <Action.CopyToClipboard
          title="Copy Link"
          content={fileUrl}
          icon={Icon.Link}
          shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
        />
      )}
      {isFolder(item) && (
        <Action
          title={isFavorite(item.id) ? "Remove Favorite" : "Add to Favorites"}
          icon={isFavorite(item.id) ? Icon.StarDisabled : Icon.Star}
          onAction={() => onToggleFavorite(item)}
        />
      )}
      <Action
        title="Refresh"
        icon={Icon.ArrowClockwise}
        onAction={onReload}
        shortcut={{ modifiers: ["cmd"], key: "r" }}
      />
      <Action
        title="Move to Trash"
        icon={Icon.Trash}
        style={Action.Style.Destructive}
        onAction={handleTrash}
        shortcut={{ modifiers: ["cmd"], key: "backspace" }}
      />
    </ActionPanel>
  );
}

function getEmptyViewContent({
  isInitialLoading,
  isLoading,
  error,
  searchText,
  currentFolderId,
}: {
  isInitialLoading?: boolean;
  isLoading: boolean;
  error?: string;
  searchText: string;
  currentFolderId?: string;
}) {
  if (error) {
    return {
      icon: Icon.ExclamationMark,
      title: "Could not load Drive",
      description: error,
    };
  }

  if (isInitialLoading || (isLoading && !searchText && !currentFolderId)) {
    return {
      icon: Icon.CircleProgress,
      title: "Loading Google Drive...",
      description: currentFolderId ? "Fetching folder contents..." : "Fetching your recent files...",
    };
  }

  if (searchText.trim()) {
    return {
      icon: Icon.MagnifyingGlass,
      title: "No matching files",
      description: `No results for "${searchText.trim()}". Try a different search term.`,
    };
  }

  if (currentFolderId) {
    return {
      icon: Icon.Folder,
      title: "Folder is empty",
      description: "This folder has no files or subfolders.",
    };
  }

  return {
    icon: Icon.Document,
    title: "No recent files",
    description: "Your recently viewed Drive files will appear here.",
  };
}

export function DriveItemList({
  items,
  isLoading,
  isInitialLoading,
  error,
  searchText,
  onSearchTextChange,
  favorites = [],
  currentFolderId,
  currentFolderName,
  onOpenFolder,
  onToggleFavorite,
  isFavorite,
  onReload,
}: DriveItemListProps) {
  const actionOptions = { onOpenFolder, onToggleFavorite, isFavorite, onReload };
  const showEmptyView = Boolean(error) || (!isLoading && items.length === 0);
  const emptyView = getEmptyViewContent({ isInitialLoading, isLoading, error, searchText, currentFolderId });
  const navigationTitle = currentFolderName ?? "Google Drive";

  return (
    <List
      isLoading={isLoading}
      isShowingDetail
      searchText={searchText}
      onSearchTextChange={onSearchTextChange}
      searchBarPlaceholder={
        currentFolderId ? `Search in ${currentFolderName ?? "folder"}...` : "Search Google Drive..."
      }
      navigationTitle={navigationTitle}
      throttle
    >
      {showEmptyView && (
        <List.EmptyView
          icon={emptyView.icon}
          title={emptyView.title}
          description={emptyView.description}
          actions={
            error ? (
              <ActionPanel>
                <Action title="Try Again" icon={Icon.ArrowClockwise} onAction={onReload} />
              </ActionPanel>
            ) : undefined
          }
        />
      )}

      {!currentFolderId && favorites.length > 0 && (
        <List.Section title="Favorites">
          {favorites.map((favorite) => {
            const favoriteItem: DriveItem = {
              id: favorite.id,
              name: favorite.name,
              kind: "folder",
              mimeType: "application/vnd.google-apps.folder",
            };

            return (
              <List.Item
                key={`favorite-${favorite.id}`}
                title={favorite.name}
                icon={Icon.Star}
                accessories={[{ text: "Favorite folder" }]}
                detail={
                  <List.Item.Detail
                    markdown={`# ${favorite.name}\n\nPinned favorite folder.`}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Type" text="Folder" />
                        <List.Item.Detail.Metadata.Label
                          title="Added"
                          text={new Date(favorite.addedAt).toLocaleDateString()}
                        />
                        <List.Item.Detail.Metadata.Link
                          title="Open in Browser"
                          text="View in Google Drive"
                          target={`https://drive.google.com/drive/folders/${favorite.id}`}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action title="Open Folder" icon={Icon.Folder} onAction={() => onOpenFolder(favoriteItem)} />
                    <Action
                      title="Remove Favorite"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      onAction={() => onToggleFavorite(favoriteItem)}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}

      <List.Section title={currentFolderId ? "Folder Contents" : "Drive"}>
        {items.map((item) => (
          <List.Item
            key={item.id}
            title={item.name}
            subtitle={getDriveItemTypeLabel(item)}
            icon={getDriveItemIcon(item)}
            accessories={[
              ...(formatModifiedTime(item.modifiedTime) ? [{ text: formatModifiedTime(item.modifiedTime)! }] : []),
              ...(item.size ? [{ text: formatFileSize(item.size)! }] : []),
            ]}
            detail={<DriveItemDetailPanel item={item} isLoading={isLoading && !isInitialLoading} />}
            actions={buildItemActions(item, actionOptions)}
          />
        ))}
      </List.Section>
    </List>
  );
}
