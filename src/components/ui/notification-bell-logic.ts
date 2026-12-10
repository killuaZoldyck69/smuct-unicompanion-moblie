export const CAT_CANVAS_WIDTH = 1920;
export const CAT_CANVAS_HEIGHT = 1080;
export const CAT_FPS = 60;
export const CAT_TOTAL_FRAMES = 479;
export const CAT_LOOP_DURATION_MS = (CAT_TOTAL_FRAMES / CAT_FPS) * 1000;

export const CLOUD_MIN_X = 519.695;
export const CLOUD_MAX_X = 1018;
export const CLOUD_MIN_Y = 173.83;
export const CLOUD_MAX_Y = 422.984;

export const CAT_CLOUD_OPACITY_INPUT_RANGE = [
  0,
  75 / CAT_TOTAL_FRAMES,
  81 / CAT_TOTAL_FRAMES,
  359 / CAT_TOTAL_FRAMES,
  362 / CAT_TOTAL_FRAMES,
  1,
];

export const CAT_CLOUD_OPACITY_OUTPUT_RANGE = [0, 0, 1, 1, 0, 0];

export const CAT_CLOUD_SCALE_INPUT_RANGE = [
  0,
  75 / CAT_TOTAL_FRAMES,
  91 / CAT_TOTAL_FRAMES,
  355 / CAT_TOTAL_FRAMES,
  358 / CAT_TOTAL_FRAMES,
  360 / CAT_TOTAL_FRAMES,
  362 / CAT_TOTAL_FRAMES,
  1,
];

export const CAT_CLOUD_SCALE_OUTPUT_RANGE = [0, 0, 1, 1, 0.9, 1.15, 0, 0];

export interface CatCloudBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes the exact pixel bounding box of the `Top 4` pink thought cloud
 * inside a square `catSize × catSize` Lottie container with `resizeMode="contain"`.
 */
export function computeCatCloudBox(catSize: number): CatCloudBox {
  const safeSize = Number.isFinite(catSize) && catSize > 0 ? catSize : 144;
  const scale = safeSize / CAT_CANVAS_WIDTH;
  const verticalPad = (safeSize - CAT_CANVAS_HEIGHT * scale) / 2;

  return {
    left: CLOUD_MIN_X * scale,
    top: verticalPad + CLOUD_MIN_Y * scale,
    width: (CLOUD_MAX_X - CLOUD_MIN_X) * scale,
    height: (CLOUD_MAX_Y - CLOUD_MIN_Y) * scale,
  };
}

/**
 * Formats unread notification count for badges and the Home cat callout cloud.
 */
export function formatNotificationCount(
  unreadCount: number,
  options?: { showZero?: boolean },
): string | null {
  const normalized =
    typeof unreadCount === "number" && Number.isFinite(unreadCount)
      ? Math.max(0, Math.floor(unreadCount))
      : 0;

  if (normalized === 0) {
    return options?.showZero ? "0" : null;
  }
  if (normalized > 99) {
    return "99+";
  }
  return String(normalized);
}
