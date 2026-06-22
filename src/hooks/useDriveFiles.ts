import { useCallback, useEffect, useState } from "react";
import { showToast, Toast } from "@raycast/api";
import { DriveItem } from "../types/drive";
import { searchDrive, listRecentDriveItems } from "../lib/drive/client";
import { toUserFacingMessage } from "../lib/errors";

type UseDriveFilesOptions = {
  parentId?: string;
  favoritesOnly?: boolean;
  favoriteIds?: string[];
  foldersOnly?: boolean;
  enabled?: boolean;
  showErrorToast?: boolean;
};

export function useDriveFiles(searchText: string, options: UseDriveFilesOptions = {}) {
  const enabled = options.enabled ?? true;
  const showErrorToast = options.showErrorToast ?? true;
  const [items, setItems] = useState<DriveItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      setIsLoading(false);
      setError(undefined);
      return;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      let nextItems: DriveItem[] = [];

      if (options.favoritesOnly && options.favoriteIds?.length) {
        const results = await Promise.all(
          options.favoriteIds.map(async (id) => {
            const result = await searchDrive({ parentId: id, pageSize: 1 });
            return result.items[0];
          }),
        );
        nextItems = results.filter(Boolean) as DriveItem[];
      } else if (searchText.trim() || options.parentId || options.foldersOnly) {
        const result = await searchDrive({
          query: searchText.trim() || undefined,
          parentId: options.parentId,
          foldersOnly: options.foldersOnly,
        });
        nextItems = result.items;
      } else {
        const result = await listRecentDriveItems();
        nextItems = result.items;
      }

      setItems(nextItems);
    } catch (err) {
      const message = toUserFacingMessage(err);
      setError(message);
      if (showErrorToast) {
        await showToast({ style: Toast.Style.Failure, title: "Drive request failed", message });
      }
    } finally {
      setIsLoading(false);
    }
  }, [
    enabled,
    options.favoriteIds,
    options.favoritesOnly,
    options.foldersOnly,
    options.parentId,
    searchText,
    showErrorToast,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const isInitialLoading = isLoading && items.length === 0;

  return { items, isLoading, isInitialLoading, error, reload: load };
}
