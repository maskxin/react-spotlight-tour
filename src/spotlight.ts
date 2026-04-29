/* ------------------------------------------------------------------ */
/*  Spotlight & popover positioning utilities                          */
/* ------------------------------------------------------------------ */

import type { TourPopoverPlacement, TourStep } from "./types";

const SPOTLIGHT_PADDING = 10;
const CARD_WIDTH = 360;
const CARD_HEIGHT = 260;
const EDGE_MARGIN = 20;
const COLLAPSE_TRANSITION_SETTLE_MS = 320;

/* ------------------------------------------------------------------ */
/*  SpotlightRect                                                      */
/* ------------------------------------------------------------------ */

export interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PopoverSize {
  width: number;
  height: number;
}

/* ------------------------------------------------------------------ */
/*  Target resolution                                                  */
/* ------------------------------------------------------------------ */

export function resolveTarget(step: TourStep): HTMLElement | null {
  for (const selector of step.targetSelectors) {
    const element = document.querySelector<HTMLElement>(selector);
    if (element) return element;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Spotlight measurement                                              */
/* ------------------------------------------------------------------ */

export function buildSpotlightRect(
  target: HTMLElement,
  padding: number,
): SpotlightRect | null {
  const rect = target.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;

  const left = Math.max(rect.left - padding, 0);
  const top = Math.max(rect.top - padding, 0);
  const right = Math.min(rect.right + padding, window.innerWidth);
  const bottom = Math.min(rect.bottom + padding, window.innerHeight);

  return {
    left,
    top,
    width: Math.max(right - left, 0),
    height: Math.max(bottom - top, 0),
  };
}

/* ------------------------------------------------------------------ */
/*  Transition helpers                                                 */
/* ------------------------------------------------------------------ */

function parseCssTimeToMs(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (trimmed.endsWith("ms")) return Number.parseFloat(trimmed.slice(0, -2)) || 0;
  if (trimmed.endsWith("s")) return (Number.parseFloat(trimmed.slice(0, -1)) || 0) * 1000;
  return Number.parseFloat(trimmed) || 0;
}

function resolveTransitionTotalMs(element: HTMLElement): number {
  const style = window.getComputedStyle(element);
  const durations = style.transitionDuration.split(",").map(parseCssTimeToMs);
  const delays = style.transitionDelay.split(",").map(parseCssTimeToMs);
  const properties = style.transitionProperty.split(",").map((p) => p.trim());
  const count = Math.max(durations.length, delays.length, properties.length, 1);

  let max = 0;
  for (let i = 0; i < count; i++) {
    const d = durations[i % durations.length] ?? 0;
    const dl = delays[i % delays.length] ?? 0;
    const prop = properties[i % properties.length] ?? "";
    if (prop === "all" || prop === "grid-template-rows") {
      max = Math.max(max, d + dl);
    }
  }
  return max;
}

function resolveRevealSettleMs(toggle: HTMLElement): number {
  const controlsId = toggle.getAttribute("aria-controls");
  if (!controlsId) return COLLAPSE_TRANSITION_SETTLE_MS;

  const controlled = document.getElementById(controlsId);
  if (!controlled) return COLLAPSE_TRANSITION_SETTLE_MS;

  let current: HTMLElement | null = controlled;
  while (current) {
    const ms = resolveTransitionTotalMs(current);
    if (ms > 0) return ms + 40;
    current = current.parentElement;
  }
  return COLLAPSE_TRANSITION_SETTLE_MS;
}

/* ------------------------------------------------------------------ */
/*  Reveal step targets (expand collapsed sections)                    */
/* ------------------------------------------------------------------ */

export function revealStepTargets(
  step: TourStep,
): { toggled: boolean; settleMs: number } {
  let toggled = false;
  let settleMs = 0;

  for (const selector of step.revealSelectors ?? []) {
    const toggle = document.querySelector<HTMLElement>(selector);
    if (!toggle) continue;

    if (toggle.getAttribute("aria-expanded") === "false") {
      toggled = true;
      settleMs = Math.max(settleMs, resolveRevealSettleMs(toggle));
      toggle.click();
    }
  }

  return { toggled, settleMs: settleMs || COLLAPSE_TRANSITION_SETTLE_MS };
}

/* ------------------------------------------------------------------ */
/*  Popover placement                                                  */
/* ------------------------------------------------------------------ */

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function resolvePopoverStyle(
  spotlight: SpotlightRect | null,
  placement: TourPopoverPlacement,
  popoverSize: PopoverSize,
): React.CSSProperties {
  if (!spotlight || placement === "center" || typeof window === "undefined") {
    return {
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const pw = popoverSize.width > 0 ? popoverSize.width : CARD_WIDTH;
  const ph = popoverSize.height > 0 ? popoverSize.height : CARD_HEIGHT;

  const centeredLeft = clamp(
    spotlight.left + spotlight.width / 2 - pw / 2,
    EDGE_MARGIN,
    window.innerWidth - pw - EDGE_MARGIN,
  );

  const belowTop = clamp(
    spotlight.top + spotlight.height + 16,
    EDGE_MARGIN,
    window.innerHeight - ph - EDGE_MARGIN,
  );
  const aboveTop = clamp(
    spotlight.top - ph - 16,
    EDGE_MARGIN,
    window.innerHeight - ph - EDGE_MARGIN,
  );

  const canAbove = spotlight.top >= ph + EDGE_MARGIN + 16;
  const canBelow = spotlight.top + spotlight.height + ph + EDGE_MARGIN + 16 <= window.innerHeight;
  const canRight = spotlight.left + spotlight.width + pw + 32 <= window.innerWidth;
  const canLeft = spotlight.left - pw - 16 >= EDGE_MARGIN;

  if (placement === "top") {
    return { left: centeredLeft, top: canAbove || !canBelow ? aboveTop : belowTop };
  }

  if (placement === "left") {
    if (canLeft) {
      return {
        left: spotlight.left - pw - 16,
        top: clamp(spotlight.top, EDGE_MARGIN, window.innerHeight - ph - EDGE_MARGIN),
      };
    }
    if (canRight) {
      return {
        left: spotlight.left + spotlight.width + 16,
        top: clamp(spotlight.top, EDGE_MARGIN, window.innerHeight - ph - EDGE_MARGIN),
      };
    }
    return { left: centeredLeft, top: canAbove || !canBelow ? aboveTop : belowTop };
  }

  // placement === "right" (default)
  if (canRight) {
    return {
      left: spotlight.left + spotlight.width + 16,
      top: clamp(spotlight.top, EDGE_MARGIN, window.innerHeight - ph - EDGE_MARGIN),
    };
  }
  if (canLeft) {
    return {
      left: spotlight.left - pw - 16,
      top: clamp(spotlight.top, EDGE_MARGIN, window.innerHeight - ph - EDGE_MARGIN),
    };
  }
  return { left: centeredLeft, top: canBelow || !canAbove ? belowTop : aboveTop };
}

export { SPOTLIGHT_PADDING, COLLAPSE_TRANSITION_SETTLE_MS };
