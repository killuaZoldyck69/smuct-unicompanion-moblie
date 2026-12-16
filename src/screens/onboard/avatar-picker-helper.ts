import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { getErrorMessage } from "@/features/auth/auth-helpers";

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;
const COMPRESS_QUALITY = 0.65;

export type PickAvatarResult =
  | { status: "selected"; uri: string }
  | { status: "canceled" }
  | { status: "error"; title: string; message: string; visibilityTime?: number };

async function resolveAssetByteSize(
  asset: ImagePicker.ImagePickerAsset,
): Promise<number | undefined> {
  if (typeof asset.fileSize === "number" && asset.fileSize > 0) {
    return asset.fileSize;
  }

  if (Platform.OS !== "web") {
    try {
      const info = await FileSystem.getInfoAsync(asset.uri);
      if (info.exists && typeof info.size === "number") {
        return info.size;
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  if (typeof fetch === "function") {
    try {
      const blob = await fetch(asset.uri).then((res) => res.blob());
      if (typeof blob.size === "number") {
        return blob.size;
      }
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export async function pickCompressedAvatar(): Promise<PickAvatarResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        status: "error",
        title: "Permission Denied",
        message:
          "Photo library access is required to select a profile picture. Please enable it in device settings.",
        visibilityTime: 4000,
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: COMPRESS_QUALITY,
      base64: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: "canceled" };
    }

    const rawAsset = result.assets[0];
    const fileSize = await resolveAssetByteSize(rawAsset);

    if (fileSize && fileSize >= MAX_AVATAR_BYTES) {
      const sizeMb = (fileSize / (1024 * 1024)).toFixed(1);
      return {
        status: "error",
        title: "Image Too Large",
        message: `Selected photo is ${sizeMb} MB after compression. Profile picture must be smaller than 3 MB.`,
        visibilityTime: 4500,
      };
    }

    return { status: "selected", uri: rawAsset.uri };
  } catch (err: unknown) {
    return {
      status: "error",
      title: "Image Selection Error",
      message: getErrorMessage(err, "Could not select photo. Please try again."),
      visibilityTime: 4000,
    };
  }
}
