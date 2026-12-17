import React, { useEffect, useMemo, useState } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";
import { Animated } from "react-native";
import { CAT_TOTAL_FRAMES } from "./notification-bell-logic";

let cachedCatLottieJson: string | null = null;

function getCatLottieJson(): string {
  if (!cachedCatLottieJson) {
    cachedCatLottieJson = JSON.stringify(require("@/assets/icons/cat.json"));
  }
  return cachedCatLottieJson;
}

export interface CatLottieProps {
  size: number;
  isPlaying: boolean;
  progressAnim: Animated.Value;
}

export const CatLottie = React.memo(function CatLottie({
  size,
  isPlaying,
  progressAnim,
}: CatLottieProps) {
  const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
  const webStyle = useMemo(() => ({ width: size, height: size }), [size]);
  const lottieData = useMemo(() => getCatLottieJson(), []);

  useEffect(() => {
    if (!dotLottie) return;

    const syncFrame = (currentFrame: number) => {
      const normalized = Math.max(
        0,
        Math.min(1, currentFrame / CAT_TOTAL_FRAMES),
      );
      progressAnim.setValue(normalized);
    };

    const handleFrame = (event: { currentFrame: number }) => {
      syncFrame(event.currentFrame);
    };

    const handleRender = (event: { currentFrame: number }) => {
      syncFrame(event.currentFrame);
    };

    const handleLoad = () => {
      syncFrame(dotLottie.currentFrame);
    };

    dotLottie.addEventListener("frame", handleFrame);
    dotLottie.addEventListener("render", handleRender);
    dotLottie.addEventListener("load", handleLoad);

    return () => {
      dotLottie.removeEventListener("frame", handleFrame);
      dotLottie.removeEventListener("render", handleRender);
      dotLottie.removeEventListener("load", handleLoad);
    };
  }, [dotLottie, progressAnim]);

  useEffect(() => {
    if (!dotLottie) return;

    if (isPlaying) {
      dotLottie.play();
      return;
    }

    dotLottie.pause();
    dotLottie.setFrame(0);
    progressAnim.setValue(0);
  }, [dotLottie, isPlaying, progressAnim]);

  return (
    <DotLottieReact
      data={lottieData}
      autoplay={isPlaying}
      loop
      dotLottieRefCallback={setDotLottie}
      style={webStyle}
    />
  );
});
