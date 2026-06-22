import { useEffect, useState } from "react";
import { Icon, List, showToast, Toast } from "@raycast/api";
import { DriveItemList } from "./components/DriveItemList";
import { AuthenticationRequired } from "./components/AuthenticationRequired";
import { useDriveFiles } from "./hooks/useDriveFiles";
import { useFavorites } from "./hooks/useFavorites";
import { isGoogleAuthorized } from "./lib/auth/google-oauth";
import { DriveItem } from "./types/drive";

export default function SearchDriveCommand() {
  const [searchText, setSearchText] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>();
  const [currentFolderName, setCurrentFolderName] = useState<string | undefined>();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const { favorites, add, remove } = useFavorites();
  const { items, isLoading, isInitialLoading, error, reload } = useDriveFiles(searchText, {
    parentId: currentFolderId,
    enabled: authorized === true,
  });

  useEffect(() => {
    void (async () => {
      setIsCheckingAuth(true);
      setAuthorized(await isGoogleAuthorized());
      setIsCheckingAuth(false);
    })();
  }, []);

  if (isCheckingAuth) {
    return (
      <List isLoading navigationTitle="Google Drive">
        <List.EmptyView
          icon={Icon.CircleProgress}
          title="Checking Google account..."
          description="Verifying your Google Drive connection."
        />
      </List>
    );
  }

  if (authorized === false) {
    return <AuthenticationRequired onAuthorized={() => setAuthorized(true)} />;
  }

  const isFavorite = (folderId: string) => favorites.some((favorite) => favorite.id === folderId);

  const handleOpenFolder = (item: DriveItem) => {
    if (item.kind === "folder") {
      setCurrentFolderId(item.id);
      setCurrentFolderName(item.name);
      setSearchText("");
    }
  };

  const handleToggleFavorite = async (item: DriveItem) => {
    if (isFavorite(item.id)) {
      await remove(item.id);
      await showToast({ style: Toast.Style.Success, title: "Removed from favorites", message: item.name });
    } else {
      await add({ id: item.id, name: item.name, addedAt: new Date().toISOString() });
      await showToast({ style: Toast.Style.Success, title: "Added to favorites", message: item.name });
    }
    await reload();
  };

  return (
    <DriveItemList
      items={items}
      isLoading={isLoading}
      isInitialLoading={isInitialLoading}
      error={error}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      favorites={favorites}
      currentFolderId={currentFolderId}
      currentFolderName={currentFolderName}
      onOpenFolder={handleOpenFolder}
      onToggleFavorite={handleToggleFavorite}
      isFavorite={isFavorite}
      onReload={reload}
    />
  );
}
