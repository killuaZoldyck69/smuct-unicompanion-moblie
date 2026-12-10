import React, { useCallback, useEffect, useMemo, useRef } from "react";
import LottieView from "lottie-react-native";
import { Animated, Easing } from "react-native";
import {
  CAT_LOOP_DURATION_MS,
  CAT_TOTAL_FRAMES,
} from "./notification-bell-logic";

const CAT_LOTTIE_SOURCE = require("@/assets/icons/cat.json");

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
  const lottieRef = useRef<LottieView>(null);
  const isLoadedRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  isPlayingRef.current = isPlaying;

  const sizeStyle = useMemo(() => ({ width: size, height: size }), [size]);

  const stopSyncedPass = useCallback(() => {
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;
    progressAnim.setValue(0);
    lottieRef.current?.reset();
  }, [progressAnim]);

  const startSyncedPass = useCallback(() => {
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;
    progressAnim.setValue(0);
    lottieRef.current?.play(0, CAT_TOTAL_FRAMES);

    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: CAT_LOOP_DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    activeAnimRef.current = anim;
    anim.start();
  }, [progressAnim]);

  const handleLoaded = useCallback(() => {
    isLoadedRef.current = true;
    if (isPlayingRef.current) {
      startSyncedPass();
    }
  }, [startSyncedPass]);

  const handleFinish = useCallback(
    (isCancelled: boolean) => {
      if (!isCancelled && isPlayingRef.current) {
        startSyncedPass();
      }
    },
    [startSyncedPass],
  );

  useEffect(() => {
    if (!isPlaying) {
      stopSyncedPass();
      return;
    }

    if (isLoadedRef.current) {
      startSyncedPass();
    }

    return () => {
      stopSyncedPass();
    };
  }, [isPlaying, startSyncedPass, stopSyncedPass]);

  return (
    <LottieView
      ref={lottieRef}
      source={CAT_LOTTIE_SOURCE}
      autoPlay={false}
      loop={false}
      resizeMode="contain"
      style={sizeStyle}
      onAnimationLoaded={handleLoaded}
      onAnimationFinish={handleFinish}
    />
  );
});
