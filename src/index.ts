/* ------------------------------------------------------------------ */
/*  react-spotlight-tour – public API                                  */
/* ------------------------------------------------------------------ */

// Types
export type {
  TourStep,
  TourPopoverPlacement,
  TourTrigger,
  TourNavigationDirection,
  TourConfig,
  TourStorageOptions,
  UseTourReturn,
} from "./types";

// Provider & hook
export { TourProvider, useTour } from "./TourProvider";
export type { TourProviderProps } from "./TourProvider";

// Default UI components
export { TourOverlay } from "./TourOverlay";
export type { TourOverlayProps } from "./TourOverlay";

export { TourCard } from "./TourCard";
export type { TourCardProps } from "./TourCard";

// Storage utilities (for advanced usage)
export {
  shouldAutoShow,
  markCompleted,
  clearCompleted,
} from "./storage";
