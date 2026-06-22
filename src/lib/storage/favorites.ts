import { LocalStorage } from "@raycast/api";
import { FavoriteFolder } from "../../types/drive";

const FAVORITES_KEY = "favorite-folders";

export async function getFavoriteFolders(): Promise<FavoriteFolder[]> {
  const raw = await LocalStorage.getItem<string>(FAVORITES_KEY);
  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw) as FavoriteFolder[];
  } catch {
    return [];
  }
}

export async function saveFavoriteFolders(favorites: FavoriteFolder[]): Promise<void> {
  await LocalStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

export async function addFavoriteFolder(folder: FavoriteFolder): Promise<FavoriteFolder[]> {
  const favorites = await getFavoriteFolders();
  if (favorites.some((item) => item.id === folder.id)) {
    return favorites;
  }

  const next = [folder, ...favorites];
  await saveFavoriteFolders(next);
  return next;
}

export async function removeFavoriteFolder(folderId: string): Promise<FavoriteFolder[]> {
  const next = (await getFavoriteFolders()).filter((item) => item.id !== folderId);
  await saveFavoriteFolders(next);
  return next;
}

export async function isFavoriteFolder(folderId: string): Promise<boolean> {
  const favorites = await getFavoriteFolders();
  return favorites.some((item) => item.id === folderId);
}
