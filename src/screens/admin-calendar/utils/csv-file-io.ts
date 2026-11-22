import { Platform } from "react-native";
import { File as ExpoFile, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

interface ShareCsvOptions {
  filename: string;
  content: string;
  dialogTitle: string;
}

export type ShareCsvOutcome = "downloaded" | "shared" | "saved";

/** Downloads a CSV on web or writes to cache and opens the native share sheet. */
export async function shareOrDownloadCsv({
  filename,
  content,
  dialogTitle,
}: ShareCsvOptions): Promise<ShareCsvOutcome> {
  if (Platform.OS === "web") {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return "downloaded";
  }

  const targetFile = new ExpoFile(Paths.cache, filename);
  targetFile.create({ overwrite: true });
  targetFile.write(content);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(targetFile.uri, {
      mimeType: "text/csv",
      dialogTitle,
    });
    return "shared";
  }

  return "saved";
}

interface PickedCsvAsset {
  uri: string;
  file?: { text: () => Promise<string> };
}

/** Reads UTF-8 CSV text from a document picker asset across web and native platforms. */
export async function readPickedCsvText(asset: PickedCsvAsset): Promise<string> {
  if (Platform.OS === "web" && asset.file) {
    return asset.file.text();
  }

  try {
    const response = await fetch(asset.uri);
    return await response.text();
  } catch {
    return new ExpoFile(asset.uri).text();
  }
}
