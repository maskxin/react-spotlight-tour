/* ------------------------------------------------------------------ */
/*  TourOverlay – spotlight overlay + popover positioning               */
/* ------------------------------------------------------------------ */

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import {
  buildSpotlightRect,
  resolvePopoverStyle,
  resolveTarget,
  revealStepTargets,
  SPOTLIGHT_PADDING,
  COLLAPSE_TRANSITION_SETTLE_MS,
  type PopoverSize,
  type SpotlightRect,
} from "./spotlight";
import { TourCard, type TourCardProps } from "./TourCard";
import { useTour } from "./TourProvider";
import type { TourStep } from "./types";

const CARD_WIDTH = 360;
const CARD_HEIGHT = 260;
const ANIMATION_SETTLE_MS = 500;

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

export interface TourOverlayProps {
  /**
   * Custom card component. Receives the same props as the default
   * `TourCard`. Use this to fully replace the card UI.
   */
  CardComponent?: ComponentType<TourCardProps>;
  /** Custom class for the backdrop layer. */
  backdropClassName?: string;
  /** Custom z-index for the backdrop. Default: 40 */
  backdropZIndex?: number;
  /** Custom z-index for the card layer. Default: 70 */
  cardZIndex?: number;
  /**
   * Border color (CSS value) for the spotlight ring.
   * Default: "rgba(59,130,246,0.5)" (blue-500/50)
   */
  spotlightBorderColor?: string;
  /**
   * Backdrop color for the overlay area outside the spotlight.
   * Default: "rgba(0,0,0,0.25)"
   */
  overlayColor?: string;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function TourOverlay({
  CardComponent = TourCard,
  backdropZIndex = 40,
  cardZIndex = 70,
  spotlightBorderColor = "rgba(59,130,246,0.5)",
  overlayColor = "rgba(0,0,0,0.25)",
}: TourOverlayProps) {
  const {
    isActive,
    currentStepIndex,
    currentStep: step,
    totalSteps,
    back,
    next,
    skip,
    finish,
  } = useTour();

  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [popoverSize, setPopoverSize] = useState<PopoverSize>({
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  });
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // ---- popover measurement ----
  useEffect(() => {
    if (!isActive || !step || typeof window === "undefined") return;

    let frameId = 0;
    let resizeObserver: ResizeObserver | null = null;

    const measurePopover = () => {
      const el = popoverRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      setPopoverSize((prev) => {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (prev.width === w && prev.height === h) return prev;
        return { width: w, height: h };
      });
    };

    frameId = window.requestAnimationFrame(measurePopover);

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measurePopover);
      if (popoverRef.current) resizeObserver.observe(popoverRef.current);
    }

    window.addEventListener("resize", measurePopover);
    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measurePopover);
    };
  }, [isActive, step]);

  // ---- spotlight measurement ----
  useEffect(() => {
    if (!isActive || !step || typeof window === "undefined") return;

    const padding = step.spotlightPadding ?? SPOTLIGHT_PADDING;
    let frameId = 0;
    let settleTimeoutId = 0;
    let retryTimeoutId = 0;
    let isSettling = false;
    let foundAt = 0;

    const measure = () => {
      const target = resolveTarget(step);
      if (!target) {
        setSpotlight(null);
        foundAt = 0;
        window.clearTimeout(retryTimeoutId);
        retryTimeoutId = window.setTimeout(() => {
          frameId = window.requestAnimationFrame(measure);
        }, 150);
        return;
      }
      window.clearTimeout(retryTimeoutId);

      if (foundAt === 0) {
        foundAt = performance.now();
        target.scrollIntoView({ block: "nearest", inline: "nearest" });
      }

      setSpotlight(buildSpotlightRect(target, padding));

      if (performance.now() - foundAt < ANIMATION_SETTLE_MS) {
        frameId = window.requestAnimationFrame(measure);
      }
    };

    const requestMeasure = (force: boolean) => {
      if (isSettling && !force) return;
      foundAt = 0;
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(measure);
    };

    const onResize = () => requestMeasure(false);

    // Reveal collapsed sections then measure
    window.clearTimeout(settleTimeoutId);
    const revealResult = revealStepTargets(step);

    if (revealResult.toggled) {
      isSettling = true;
      settleTimeoutId = window.setTimeout(() => {
        isSettling = false;
        requestMeasure(true);
      }, revealResult.settleMs);
    } else {
      requestMeasure(true);
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);

    // Observe DOM mutations around the target
    let observer: MutationObserver | null = null;
    const attachObserver = () => {
      const target = resolveTarget(step);
      if (!target) return;
      observer = new MutationObserver(() => requestMeasure(true));
      observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
      if (target.parentElement) {
        observer.observe(target.parentElement, {
          childList: true,
          subtree: true,
        });
      }
    };
    attachObserver();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(settleTimeoutId);
      window.clearTimeout(retryTimeoutId);
      observer?.disconnect();
      isSettling = false;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [isActive, step]);

  // ---- ESC to close ----
  useEffect(() => {
    if (!isActive) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isActive, skip]);

  const popoverStyle = useMemo(
    () =>
      step
        ? resolvePopoverStyle(spotlight, step.placement ?? "right", popoverSize)
        : {},
    [popoverSize, spotlight, step],
  );

  if (!isActive || !step) return null;

  return (
    <>
      {/* Backdrop + spotlight */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{ zIndex: backdropZIndex }}
        aria-hidden="true"
      >
        {spotlight ? (
          <div
            className="absolute rounded-2xl bg-transparent"
            style={{
              left: spotlight.left,
              top: spotlight.top,
              width: spotlight.width,
              height: spotlight.height,
              border: `1px solid ${spotlightBorderColor}`,
              boxShadow: `0 0 0 9999px ${overlayColor}`,
              transition: "left 220ms ease-out, top 220ms ease-out, width 220ms ease-out, height 220ms ease-out",
            }}
          />
        ) : (
          <div className="absolute inset-0" style={{ backgroundColor: overlayColor }} />
        )}
      </div>

      {/* Tour card */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{ zIndex: cardZIndex }}
        role="presentation"
      >
        <div
          ref={popoverRef}
          className="absolute"
          style={{
            ...popoverStyle,
            transition: "left 220ms ease-out, top 220ms ease-out, transform 220ms ease-out",
          }}
        >
          <CardComponent
            step={step}
            currentStep={currentStepIndex}
            totalSteps={totalSteps}
            onBack={back}
            onNext={next}
            onClose={skip}
            onFinish={finish}
          />
        </div>
      </div>
    </>
  );
}
