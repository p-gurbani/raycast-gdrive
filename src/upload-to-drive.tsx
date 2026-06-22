import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Form,
  Icon,
  getPreferenceValues,
  getSelectedFinderItems,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { AuthenticationRequired } from "./components/AuthenticationRequired";
import { FolderPicker } from "./components/FolderPicker";
import { useDriveFiles } from "./hooks/useDriveFiles";
import { useFavorites } from "./hooks/useFavorites";
import { isGoogleAuthorized } from "./lib/auth/google-oauth";
import { getDriveItem } from "./lib/drive/client";
import { uploadLocalFiles } from "./lib/drive/upload";
import { DriveItem, Preferences } from "./types/drive";
import { toUserFacingMessage } from "./lib/errors";

type UploadFormValues = {
  files: string[];
  folderId: string;
};

type FolderOption = {
  id: string;
  name: string;
  source: "default" | "favorite" | "custom" | "search";
};

function getFolderOptionIcon(source: FolderOption["source"]) {
  if (source === "favorite") {
    return Icon.Star;
  }
  return Icon.Folder;
}

export default function UploadToDriveCommand() {
  const { push } = useNavigation();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [files, setFiles] = useState<string[]>([]);
  const [folderId, setFolderId] = useState<string>("");
  const [folderSearchText, setFolderSearchText] = useState("");
  const [defaultFolder, setDefaultFolder] = useState<FolderOption | undefined>();
  const [customFolders, setCustomFolders] = useState<FolderOption[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const { favorites, isLoading: favoritesLoading } = useFavorites();
  const preferences = getPreferenceValues<Preferences>();

  const isSearchingFolders = folderSearchText.trim().length > 0;
  const { items: searchFolders, isLoading: foldersLoading } = useDriveFiles(folderSearchText, {
    foldersOnly: true,
    enabled: isSearchingFolders,
    showErrorToast: false,
  });
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoadingDefaultFolder, setIsLoadingDefaultFolder] = useState(false);

  const folderOptions = useMemo(() => {
    const options: FolderOption[] = [];
    const seen = new Set<string>();

    const addOption = (option: FolderOption) => {
      if (seen.has(option.id)) {
        return;
      }
      seen.add(option.id);
      options.push(option);
    };

    if (defaultFolder) {
      addOption(defaultFolder);
    }

    for (const favorite of favorites) {
      addOption({ id: favorite.id, name: favorite.name, source: "favorite" });
    }

    for (const custom of customFolders) {
      addOption(custom);
    }

    if (isSearchingFolders) {
      for (const folder of searchFolders) {
        addOption({ id: folder.id, name: folder.name, source: "search" });
      }
    }

    return options;
  }, [customFolders, defaultFolder, favorites, isSearchingFolders, searchFolders]);

  const selectFolder = useCallback((folder: DriveItem) => {
    setCustomFolders((prev) => {
      if (prev.some((item) => item.id === folder.id)) {
        return prev;
      }
      return [...prev, { id: folder.id, name: folder.name, source: "custom" }];
    });
    setFolderId(folder.id);
    setFolderSearchText("");
  }, []);

  const openFolderPicker = useCallback(() => {
    push(<FolderPicker onSelect={selectFolder} />);
  }, [push, selectFolder]);

  useEffect(() => {
    void (async () => {
      setIsCheckingAuth(true);
      setAuthorized(await isGoogleAuthorized());
      setIsCheckingAuth(false);

      try {
        const selected = await getSelectedFinderItems();
        setFiles(selected.map((item) => item.path));
      } catch {
        setFiles([]);
      }

      setIsInitializing(false);
    })();
  }, []);

  useEffect(() => {
    if (favoritesLoading) {
      return;
    }

    void (async () => {
      if (preferences.defaultUploadFolderId) {
        setIsLoadingDefaultFolder(true);
        try {
          const folder = await getDriveItem(preferences.defaultUploadFolderId);
          setDefaultFolder({
            id: folder.id,
            name: `Default: ${folder.name}`,
            source: "default",
          });
          setFolderId((current) => current || folder.id);
          return;
        } catch {
          setDefaultFolder({
            id: preferences.defaultUploadFolderId,
            name: "Default folder",
            source: "default",
          });
          setFolderId((current) => current || preferences.defaultUploadFolderId!);
          return;
        } finally {
          setIsLoadingDefaultFolder(false);
        }
      }

      setDefaultFolder(undefined);
      setFolderId((current) => current || favorites[0]?.id || "");
    })();
  }, [favorites, favoritesLoading, preferences.defaultUploadFolderId]);

  const handleSubmit = async (values: UploadFormValues) => {
    const filePaths = (values.files ?? []).filter(Boolean);
    const destinationId = values.folderId?.trim();

    if (!destinationId) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Choose a destination folder",
        message: "Select a folder from the dropdown or browse Drive.",
      });
      return;
    }

    if (filePaths.length === 0) {
      await showToast({
        style: Toast.Style.Failure,
        title: "No files selected",
        message: "Pick files in Finder or use the file picker above.",
      });
      return;
    }

    const destinationName = folderOptions.find((option) => option.id === destinationId)?.name ?? "Drive";
    setIsUploading(true);

    const toast = await showToast({ style: Toast.Style.Animated, title: "Uploading to Google Drive..." });

    try {
      const uploaded = await uploadLocalFiles(filePaths, destinationId);
      toast.style = Toast.Style.Success;
      toast.title = "Upload complete";
      toast.message = `${uploaded.length} item(s) uploaded to ${destinationName}`;
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Upload failed";
      toast.message = toUserFacingMessage(error);
    } finally {
      setIsUploading(false);
    }
  };

  if (authorized === false) {
    return <AuthenticationRequired onAuthorized={() => setAuthorized(true)} />;
  }

  if (isCheckingAuth || isInitializing || favoritesLoading) {
    return (
      <Form>
        <Form.Description
          title={isCheckingAuth ? "Checking Google account..." : "Preparing upload form..."}
          text={
            isCheckingAuth
              ? "Verifying your Google Drive connection."
              : "Loading Finder selection and destination folders."
          }
        />
      </Form>
    );
  }

  const isResolvingFolders = isLoadingDefaultFolder || (isSearchingFolders && foldersLoading);

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={isUploading ? "Uploading…" : "Upload to Drive"}
            icon={Icon.Upload}
            onSubmit={handleSubmit}
          />
          <Action title="Browse Drive Folders" icon={Icon.Folder} onAction={openFolderPicker} />
        </ActionPanel>
      }
    >
      <Form.FilePicker
        id="files"
        title="Files to Upload"
        value={files}
        onChange={setFiles}
        allowMultipleSelection
        canChooseFiles
        canChooseDirectories
      />

      {files.length === 0 && (
        <Form.Description
          title="Tip"
          text="Select files in Finder before running this command, or use the picker above to browse locally."
        />
      )}

      <Form.Dropdown
        id="folderId"
        title="Destination Folder"
        value={folderId}
        onChange={setFolderId}
        filtering={false}
        onSearchTextChange={setFolderSearchText}
        throttle
        isLoading={isResolvingFolders}
        placeholder={isLoadingDefaultFolder ? "Loading default folder..." : "Search Drive folders..."}
      >
        {folderOptions.length === 0 ? (
          <Form.Dropdown.Item
            value=""
            title={
              isResolvingFolders
                ? "Searching folders..."
                : isSearchingFolders
                  ? "No folders found"
                  : "Type to search Drive folders..."
            }
          />
        ) : (
          folderOptions.map((option) => (
            <Form.Dropdown.Item
              key={option.id}
              value={option.id}
              title={option.name}
              icon={getFolderOptionIcon(option.source)}
            />
          ))
        )}
      </Form.Dropdown>

      {folderOptions.length === 0 && !isSearchingFolders && (
        <Form.Description
          title="No destination folders yet"
          text="Search above to find a folder, use Browse Drive Folders from the action menu, add favorites in Search Drive, or set a default folder in extension preferences."
        />
      )}

      {isUploading && (
        <Form.Description
          title="Upload in progress..."
          text={`Uploading ${files.length} item(s) to Google Drive. Please wait.`}
        />
      )}
    </Form>
  );
}
