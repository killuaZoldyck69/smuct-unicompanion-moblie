import type { CreateMaterialPayload, MaterialSectionTab } from "../types";

export interface StagedMaterialAttachment {
  id: string;
  localUri: string;
  name: string;
  size?: number;
  type?: string;
  mimeType?: string;
  uploadedUrl?: string;
  driveFileId?: string;
}

export interface UploadMaterialModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateMaterialPayload) => Promise<void> | void;
  isPending: boolean;
  canManage: boolean;
  initialTab: MaterialSectionTab;
  courseTitle?: string;
}
