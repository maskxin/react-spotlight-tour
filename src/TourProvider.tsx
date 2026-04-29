/* ------------------------------------------------------------------ */
/*  TourProvider – React context that manages tour state               */
/* ------------------------------------------------------------------ */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { markCompleted, shouldAutoShow } from "./storage";
import type {
  TourConfig,
  TourStep,
  TourTrigger,
  UseTourReturn,
} from "./types";

/* ------------------------------------------------------------------ */
/*  Internal state                                                     */
/* ------------------------------------------------------------------ */

interface TourState {
  visible: boolean;
  currentStep: number;
  trigger: TourTrigger | null;
}

const hiddenState: TourState = {
  visible: false,
  currentStep: 0,
  trigger: null,
};

/* ------------------------------------------------------------------ */
/*  Context                                                            */
/* ------------------------------------------------------------------ */

const TourContext = createContext<UseTourReturn | null>(null);

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export interface TourProviderProps extends TourConfig {
  children: ReactNode;
}

export function TourProvider({
  steps,
  autoShow = true,
  storage,
  onStart,
  onStepChange,
  onComplete,
  onSkip,
  children,
}: TourProviderProps) {
  const storageKey = storage?.storageKey;
  const legacyKeys = storage?.legacyKeys;

  const [state, setState] = useState<TourState>(hiddenState);

  // Auto-show on mount
  useEffect(() => {
    if (!autoShow) return;
    if (shouldAutoShow(storageKey, legacyKeys)) {
      setState({ visible: true, currentStep: 0, trigger: "auto" });
      onStart?.("auto");
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = useCallback(() => {
    setState((prev) => {
      const nextIdx = Math.min(prev.currentStep + 1, steps.length - 1);
      if (nextIdx !== prev.currentStep) {
        onStepChange?.(nextIdx, "next");
      }
      return { ...prev, currentStep: nextIdx };
    });
  }, [steps.length, onStepChange]);

  const back = useCallback(() => {
    setState((prev) => {
      const prevIdx = Math.max(prev.currentStep - 1, 0);
      if (prevIdx !== prev.currentStep) {
        onStepChange?.(prevIdx, "back");
      }
      return { ...prev, currentStep: prevIdx };
    });
  }, [onStepChange]);

  const close = useCallback(() => {
    markCompleted(storageKey);
    setState((prev) => {
      onSkip?.(prev.currentStep);
      return { ...prev, visible: false, currentStep: 0 };
    });
  }, [storageKey, onSkip]);

  const finish = useCallback(() => {
    markCompleted(storageKey);
    onComplete?.();
    setState((prev) => ({ ...prev, visible: false, currentStep: 0 }));
  }, [storageKey, onComplete]);

  const start = useCallback(
    (trigger: TourTrigger = "manual") => {
      setState({ visible: true, currentStep: 0, trigger });
      onStart?.(trigger);
    },
    [onStart],
  );

  const value: UseTourReturn = useMemo(
    () => ({
      isActive: state.visible,
      currentStepIndex: state.currentStep,
      currentStep: steps[state.currentStep],
      totalSteps: steps.length,
      trigger: state.trigger,
      next,
      back,
      skip: close,
      finish,
      start,
    }),
    [state, steps, next, back, close, finish, start],
  );

  return (
    <TourContext.Provider value={value}>{children}</TourContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

/**
 * Access tour state and controls from any component inside `TourProvider`.
 *
 * Can also be used headless — call `useTour()` to get state and controls
 * without rendering the default `TourOverlay` UI.
 */
export function useTour(): UseTourReturn {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error("useTour() must be used within a <TourProvider>.");
  }
  return ctx;
}
