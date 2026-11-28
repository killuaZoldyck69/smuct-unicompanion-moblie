import { Platform } from "react-native";
import api from "./api";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

/**
 * Standard project folder structure for Cloudinary media assets.
 * Keeps all files under "smuct-unicompanion" organized by feature.
 */
export const CLOUDINARY_FOLDERS = {
  PROJECT_ROOT: "smuct-unicompanion",
  CAMPUS_HUB: {
    ROOT: "smuct-unicompanion/campus-hub",
    MEMES: "smuct-unicompanion/campus-hub/memes",
    LOST_FOUND: "smuct-unicompanion/campus-hub/lost-found",
    LOST_FOUND_CLAIMS: "smuct-unicompanion/campus-hub/lost-found/claims",
    MARKETPLACE: "smuct-unicompanion/campus-hub/marketplace",
    FORUM: "smuct-unicompanion/campus-hub/forum",
  },
  PROFILES: "smuct-unicompanion/profiles",
  NOTICES: "smuct-unicompanion/notices",
  BLOOD: "smuct-unicompanion/blood",
} as const;

export type CloudinaryFolder =
  | (typeof CLOUDINARY_FOLDERS.CAMPUS_HUB)[keyof typeof CLOUDINARY_FOLDERS.CAMPUS_HUB]
  | typeof CLOUDINARY_FOLDERS.PROFILES
  | typeof CLOUDINARY_FOLDERS.NOTICES
  | typeof CLOUDINARY_FOLDERS.BLOOD
  | typeof CLOUDINARY_FOLDERS.PROJECT_ROOT
  | (string & {});

export function getMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "heic":
      return "image/heic";
    case "jpg":
    case "jpeg":
    default:
      return "image/jpeg";
  }
}

export async function createSingleImageFormData(
  localUri: string,
  fieldName: string = "image"
): Promise<FormData> {
  const filename = localUri.split("/").pop() ?? `upload-${Date.now()}.jpg`;
  const type = getMimeType(filename);
  const formData = new FormData();

  if (Platform.OS === "web") {
    const response = await fetch(localUri);
    const blob = await response.blob();
    formData.append(fieldName, blob, filename);
  } else {
    formData.append(fieldName, {
      uri: localUri,
      name: filename,
      type,
    } as any);
  }

  return formData;
}

/**
 * Uploads a single image to Cloudinary securely via the backend API.
 */
export async function uploadImageToCloudinary(
  localUri: string,
  folder: CloudinaryFolder = CLOUDINARY_FOLDERS.PROJECT_ROOT
): Promise<CloudinaryUploadResult> {
  if (!localUri || typeof localUri !== "string" || !localUri.trim()) {
    throw new Error("Invalid image URI provided.");
  }

  const formData = await createSingleImageFormData(localUri, "image");
  formData.append("folder", folder);

  const response = await api.post("/upload/image", formData, {
    timeout: 60000,
  });

  const data = response.data?.data;
  if (!data?.secureUrl) {
    throw new Error(response.data?.message ?? "Image upload failed");
  }

  return {
    secureUrl: data.secureUrl,
    publicId: data.publicId ?? "",
  };
}

/**
 * Uploads multiple images in a single batch to Cloudinary securely via the backend API.
 */
export async function uploadMultipleImages(
  localUris: string[],
  folder: CloudinaryFolder = CLOUDINARY_FOLDERS.PROJECT_ROOT
): Promise<CloudinaryUploadResult[]> {
  if (!localUris || localUris.length === 0) {
    return [];
  }

  const formData = new FormData();

  for (const uri of localUris) {
    if (!uri || typeof uri !== "string" || !uri.trim()) {
      continue;
    }

    const filename = uri.split("/").pop() ?? "upload.jpg";
    const type = getMimeType(filename);

    if (Platform.OS === "web") {
      const res = await fetch(uri);
      const blob = await res.blob();
      formData.append("images", blob, filename);
    } else {
      formData.append("images", {
        uri,
        name: filename,
        type,
      } as any);
    }
  }

  formData.append("folder", folder);

  const response = await api.post("/upload/images", formData, {
    timeout: 60000,
  });

  const list = response.data?.data;
  if (!Array.isArray(list)) {
    throw new Error(response.data?.message ?? "Multiple image upload failed");
  }

  return list.map((item: any) => ({
    secureUrl: item.secureUrl,
    publicId: item.publicId ?? "",
  }));
}

/**
 * Deletes a file or image from Cloudinary storage via the backend API.
 * Non-blocking: returns true/false, safely handles failures.
 */
export async function deleteFileFromCloudinaryApi(
  urlOrPublicId: string,
  resourceType: "image" | "raw" | "auto" = "raw"
): Promise<boolean> {
  if (!urlOrPublicId || typeof urlOrPublicId !== "string" || !urlOrPublicId.trim()) {
    return false;
  }
  try {
    const res = await api.post("/upload/delete", {
      url: urlOrPublicId,
      resourceType,
    });
    return Boolean(res.data?.data?.success);
  } catch (err) {
    console.warn("[Cloudinary] Failed to delete file:", err);
    return false;
  }
}
