import { useCallback, useEffect, useState } from "react";
import { FavoriteFolder } from "../types/drive";
import { addFavoriteFolder, getFavoriteFolders, removeFavoriteFolder } from "../lib/storage/favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteFolder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    const next = await getFavoriteFolders();
    setFavorites(next);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(async (folder: FavoriteFolder) => {
    const next = await addFavoriteFolder(folder);
    setFavorites(next);
    return next;
  }, []);

  const remove = useCallback(async (folderId: string) => {
    const next = await removeFavoriteFolder(folderId);
    setFavorites(next);
    return next;
  }, []);

  return { favorites, isLoading, refresh, add, remove };
}
