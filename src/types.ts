/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

/** Where the popover card should be placed relative to the spotlight. */
export type TourPopoverPlacement = "center" | "right" | "left" | "top";

/** How the tour was triggered. */
export type TourTrigger = "auto" | "manual";

/** Navigation direction. */
export type TourNavigationDirection = "next" | "back";

/** A single step in the guided tour. */
export interface TourStep {
  /** Unique identifier for the step. */
  id: string;
  /** Step title displayed in the card header. */
  title: string;
  /** Step description body text. */
  description: string;
  /** Optional tip text shown in a highlighted box. */
  tip?: string;
  /**
   * CSS selectors to locate the target element to spotlight.
   * The first selector that matches a visible element wins.
   */
  targetSelectors: string[];
  /** Extra padding (px) around the spotlight rectangle. Default: 10 */
  spotlightPadding?: number;
  /**
   * CSS selectors for toggle elements that should be expanded/revealed
   * before measuring the target (e.g. collapsed sidebar sections).
   * The element must have `aria-expanded="false"` to be toggled.
   */
  revealSelectors?: string[];
  /** Popover card placement relative to the spotlight. Default: "right" */
  placement?: TourPopoverPlacement;
}

/* ------------------------------------------------------------------ */
/*  Configuration                                                      */
/* ------------------------------------------------------------------ */

/** Options for the storage layer. */
export interface TourStorageOptions {
  /**
   * The localStorage key used to persist tour completion.
   * Default: "react-spotlight-tour.completed"
   */
  storageKey?: string;
  /**
   * Additional legacy keys to check. If any of these are set to "true",
   * the tour will not auto-show.
   */
  legacyKeys?: string[];
}

/** Configuration passed to `TourProvider`. */
export interface TourConfig {
  /** The ordered list of steps to display. */
  steps: TourStep[];
  /**
   * Whether to automatically show the tour on mount if it hasn't been
   * completed yet. Default: true
   */
  autoShow?: boolean;
  /** Storage options. */
  storage?: TourStorageOptions;
  /** Callback fired when the tour starts. */
  onStart?: (trigger: TourTrigger) => void;
  /** Callback fired when the user navigates between steps. */
  onStepChange?: (stepIndex: number, direction: TourNavigationDirection) => void;
  /** Callback fired when the tour is completed (user clicks finish on last step). */
  onComplete?: () => void;
  /** Callback fired when the user skips/closes the tour before finishing. */
  onSkip?: (stepIndex: number) => void;
}

/* ------------------------------------------------------------------ */
/*  Hook return                                                        */
/* ------------------------------------------------------------------ */

/** Return type of `useTour()`. Use this for headless implementations. */
export interface UseTourReturn {
  /** Whether the tour overlay is currently visible. */
  isActive: boolean;
  /** Zero-based index of the current step. */
  currentStepIndex: number;
  /** The current step object. */
  currentStep: TourStep | undefined;
  /** Total number of steps. */
  totalSteps: number;
  /** How the tour was triggered. `null` when inactive. */
  trigger: TourTrigger | null;
  /** Navigate to the next step. No-op on the last step. */
  next: () => void;
  /** Navigate to the previous step. No-op on the first step. */
  back: () => void;
  /** Close the tour and mark it as completed. */
  skip: () => void;
  /** Finish the tour (called on the last step). */
  finish: () => void;
  /** Programmatically start/restart the tour. */
  start: (trigger?: TourTrigger) => void;
}
