import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

const getMinuteBucket = (): number => Math.floor(Date.now() / 60_000) * 60_000;

export function useMinuteClock(): Date {
  const [minuteTick, setMinuteTick] = useState<number>(getMinuteBucket);

  useEffect(() => {
    const sync = () => setMinuteTick(getMinuteBucket());
    const interval = setInterval(sync, 60_000);
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        sync();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return useMemo(() => new Date(minuteTick), [minuteTick]);
}
