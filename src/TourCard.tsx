/* ------------------------------------------------------------------ */
/*  TourCard – default step card UI (Tailwind)                         */
/* ------------------------------------------------------------------ */

import type { TourStep } from "./types";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export interface TourCardProps {
  step: TourStep;
  currentStep: number;
  totalSteps: number;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
  onFinish: () => void;
}

export function TourCard({
  step,
  currentStep,
  totalSteps,
  onBack,
  onNext,
  onClose,
  onFinish,
}: TourCardProps) {
  const isFirst = currentStep === 0;
  const isLast = currentStep === totalSteps - 1;

  return (
    <section
      className="rst-card pointer-events-auto flex w-[min(360px,calc(100vw-32px))] flex-col gap-4 rounded-2xl border border-white/10 bg-neutral-900 p-4 shadow-2xl"
      aria-label="Guided tour"
      role="dialog"
      aria-modal="true"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-xs text-neutral-400">
            Step {currentStep + 1} of {totalSteps}
          </p>
          <h2 className="mt-1 text-lg font-medium text-white">
            {step.title}
          </h2>
        </div>
        <button
          type="button"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-sm text-neutral-400 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
          aria-label="Close tour"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {/* Description */}
      <p className="m-0 text-sm leading-relaxed text-neutral-300">
        {step.description}
      </p>

      {/* Tip */}
      {step.tip && (
        <div className="flex gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
          <span className="shrink-0 text-sm leading-relaxed" aria-hidden="true">
            💡
          </span>
          <p className="m-0 text-[13px] leading-relaxed text-neutral-400">
            {step.tip}
          </p>
        </div>
      )}

      {/* Progress dots */}
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: totalSteps }, (_, i) => (
          <span
            key={`dot-${i}`}
            className={cn(
              "h-2 rounded-full transition-all duration-150",
              i === currentStep
                ? "w-5 bg-blue-500"
                : i < currentStep
                  ? "w-3 bg-white/20"
                  : "w-2 bg-white/10",
            )}
          />
        ))}
      </div>

      {/* Actions */}
      {isLast ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="rounded-xl border border-blue-500/50 bg-blue-500/10 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500/20"
            onClick={onFinish}
          >
            Finish
          </button>
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-neutral-400 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
            onClick={onClose}
          >
            Skip
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className={cn(
              "rounded-xl border px-3 py-2 text-sm transition-all",
              isFirst
                ? "border-transparent bg-transparent text-neutral-600 opacity-0"
                : "border-white/10 bg-white/5 text-neutral-400 hover:border-white/20 hover:bg-white/10 hover:text-white",
            )}
            onClick={onBack}
            disabled={isFirst}
            aria-hidden={isFirst}
            tabIndex={isFirst ? -1 : 0}
          >
            Back
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-neutral-400 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
              onClick={onClose}
            >
              Skip tour
            </button>
            <button
              type="button"
              className="rounded-xl border border-blue-500/50 bg-blue-500/10 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500/20"
              onClick={onNext}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
