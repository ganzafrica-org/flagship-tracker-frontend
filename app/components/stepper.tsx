import { createContext, useContext, type ReactNode } from "react";
import { Button, Card, Spinner } from "@heroui/react";
import { IconCheck } from "@tabler/icons-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StepConfig {
  /** Unique step id */
  id: string;
  /** Display label shown under / next to the step number */
  label: string;
  /** Short line under the label */
  description?: string;
  /**
   * When true the step is considered optional — a "Skip" button is shown
   * instead of "Next" unless the user has touched at least one field on
   * the step (then it switches back to "Next").
   */
  optional?: boolean;
}

export interface StepperProps {
  steps: StepConfig[];
  /** Zero-based index of the currently visible step */
  currentStep: number;
  onNext: () => void;
  onBack: () => void;
  /** Called when the user skips an optional step */
  onSkip: () => void;
  /** Called when the user submits (last step) */
  onSubmit: () => void;
  /** Whether any field on the current step has been touched/filled */
  stepHasValue?: boolean;
  /** Whether any required field on the current step is invalid (zod / react-aria) */
  stepHasError?: boolean;
  /** Disable the Next/Submit button */
  isNextDisabled?: boolean;
  /** Show spinner on Next/Submit */
  isSubmitting?: boolean;
  /** Optional label for submit action */
  submitLabel?: string;
  /** When provided, shows a "Save Draft" button to the right of Submit on the last step. */
  onSaveDraft?: () => void;
  /** Label for the save-draft action. Defaults to "Save Draft". */
  saveDraftLabel?: string;
  /** Show spinner on the save-draft button. */
  isSavingDraft?: boolean;
  /** Layout direction */
  orientation?: "horizontal" | "vertical";
  /** Content for the current step */
  children: ReactNode;
  className?: string;
}

// ─── Context (so children can read current step index) ────────────────────────

interface StepperContextValue {
  currentStep: number;
  totalSteps: number;
}

const StepperContext = createContext<StepperContextValue>({ currentStep: 0, totalSteps: 1 });
export const useStepperContext = () => useContext(StepperContext);

// ─── Step indicator ──────────────────────────────────────────────────────────

interface StepIndicatorProps {
  index: number;
  label: string;
  description?: string;
  isCurrent: boolean;
  isCompleted: boolean;
  isLast: boolean;
  orientation: "horizontal" | "vertical";
}

function stepCircleClass(isCurrent: boolean, isCompleted: boolean) {
  const base =
    "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors";
  if (isCompleted) return `${base} border-(--accent) bg-(--accent) text-(--accent-foreground)`;
  if (isCurrent) {
    return `${base} border-(--accent) bg-white text-(--accent) shadow-[0_0_0_4px_color-mix(in_oklch,var(--accent)_16%,transparent)]`;
  }
  return `${base} border-(--border) bg-white text-(--muted)`;
}

function StepIndicator({
  index,
  label,
  description,
  isCurrent,
  isCompleted,
  isLast,
  orientation,
}: StepIndicatorProps) {
  const circleClass = stepCircleClass(isCurrent, isCompleted);
  const labelClass = `text-xs leading-tight transition-colors ${
    isCurrent || isCompleted ? "font-semibold text-(--foreground)" : "font-medium text-(--muted)"
  }`;

  if (orientation === "vertical") {
    return (
      <div className="flex gap-3">
        <div className="flex flex-col items-center">
          <div className={circleClass}>
            {isCompleted ? <IconCheck size={15} stroke={2.5} /> : index + 1}
          </div>
          {!isLast && (
            <div className={`mt-1 min-h-6 w-0.5 flex-1 ${isCompleted ? "bg-(--accent)" : "bg-(--border)"}`} />
          )}
        </div>
        <div className="pb-4 pt-1.5">
          <div className={labelClass}>{label}</div>
          {description ? <div className="mt-0.5 text-[11px] text-(--muted)">{description}</div> : null}
        </div>
      </div>
    );
  }

  return null;
}

function HorizontalStep({
  index,
  label,
  description,
  isCurrent,
  isCompleted,
  isFirst,
  isLast,
  lineBeforeDone,
  lineAfterDone,
}: {
  index: number;
  label: string;
  description?: string;
  isCurrent: boolean;
  isCompleted: boolean;
  isFirst: boolean;
  isLast: boolean;
  lineBeforeDone: boolean;
  lineAfterDone: boolean;
}) {
  const labelClass = `mt-2.5 px-1 text-center text-xs leading-tight ${
    isCurrent || isCompleted ? "font-semibold text-(--foreground)" : "font-medium text-(--muted)"
  }`;

  return (
    <div className="flex min-w-[4.5rem] flex-1 flex-col items-center">
      <div className="flex w-full items-center">
        <div className={`h-0.5 flex-1 ${isFirst ? "bg-transparent" : lineBeforeDone ? "bg-(--accent)" : "bg-(--border)"}`} />
        <div className={stepCircleClass(isCurrent, isCompleted)}>
          {isCompleted ? <IconCheck size={15} stroke={2.5} /> : index + 1}
        </div>
        <div className={`h-0.5 flex-1 ${isLast ? "bg-transparent" : lineAfterDone ? "bg-(--accent)" : "bg-(--border)"}`} />
      </div>
      <p className={labelClass}>{label}</p>
      {description ? <p className="mt-0.5 px-1 text-center text-[11px] leading-tight text-(--muted)">{description}</p> : null}
    </div>
  );
}

// ─── Main Stepper ─────────────────────────────────────────────────────────────

export function Stepper({
  steps,
  currentStep,
  onNext,
  onBack,
  onSkip,
  onSubmit,
  stepHasValue = false,
  stepHasError = false,
  isNextDisabled = false,
  isSubmitting = false,
  submitLabel,
  onSaveDraft,
  saveDraftLabel,
  isSavingDraft = false,
  orientation = "horizontal",
  children,
  className = "",
}: StepperProps) {
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;
  const currentConfig = steps[currentStep];
  const isOptional = Boolean(currentConfig?.optional);

  // "Skip" shows only if the step is optional AND the user hasn't filled anything
  const showSkip = isOptional && !stepHasValue;

  if (orientation === "vertical") {
    return (
      <StepperContext.Provider value={{ currentStep, totalSteps: steps.length }}>
        <div className={`flex gap-6 ${className}`}>
          {/* Left: vertical step track */}
          <div className="flex flex-col w-44 shrink-0">
            {steps.map((step, i) => (
              <StepIndicator
                key={step.id}
                index={i}
                label={step.label}
                description={step.description}
                isCurrent={i === currentStep}
                isCompleted={i < currentStep}
                isLast={i === steps.length - 1}
                orientation="vertical"
              />
            ))}
          </div>

          {/* Right: content + actions */}
          <div className="flex-1 flex flex-col gap-6 min-w-0">
            <div className="flex-1">{children}</div>
            <StepperActions
              isFirst={isFirst}
              isLast={isLast}
              showSkip={showSkip}
              isNextDisabled={isNextDisabled || stepHasError}
              isSubmitting={isSubmitting}
              onBack={onBack}
              onNext={onNext}
              onSkip={onSkip}
              onSubmit={onSubmit}
              submitLabel={submitLabel}
              onSaveDraft={onSaveDraft}
              saveDraftLabel={saveDraftLabel}
              isSavingDraft={isSavingDraft}
            />
          </div>
        </div>
      </StepperContext.Provider>
    );
  }

  return (
    <StepperContext.Provider value={{ currentStep, totalSteps: steps.length }}>
      <div className={`flex flex-col gap-4 ${className}`}>
        <Card className="overflow-x-auto px-4 py-5 sm:px-8">
          <div className="flex w-full min-w-[36rem] items-start">
            {steps.map((step, i) => (
              <HorizontalStep
                key={step.id}
                index={i}
                label={step.label}
                description={step.description}
                isCurrent={i === currentStep}
                isCompleted={i < currentStep}
                isFirst={i === 0}
                isLast={i === steps.length - 1}
                lineBeforeDone={i <= currentStep}
                lineAfterDone={i < currentStep}
              />
            ))}
          </div>
        </Card>

        {/* Content + actions card */}
        <Card className="p-6 flex flex-col gap-6">
          <div>{children}</div>
          <StepperActions
            isFirst={isFirst}
            isLast={isLast}
            showSkip={showSkip}
            isNextDisabled={isNextDisabled || stepHasError}
            isSubmitting={isSubmitting}
            onBack={onBack}
            onNext={onNext}
            onSkip={onSkip}
            onSubmit={onSubmit}
            submitLabel={submitLabel}
            onSaveDraft={onSaveDraft}
            saveDraftLabel={saveDraftLabel}
            isSavingDraft={isSavingDraft}
          />
        </Card>
      </div>
    </StepperContext.Provider>
  );
}

// ─── Action buttons ───────────────────────────────────────────────────────────

interface StepperActionsProps {
  isFirst: boolean;
  isLast: boolean;
  showSkip: boolean;
  isNextDisabled: boolean;
  isSubmitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  onSaveDraft?: () => void;
  saveDraftLabel?: string;
  isSavingDraft?: boolean;
}

function StepperActions({
  isFirst,
  isLast,
  showSkip,
  isNextDisabled,
  isSubmitting,
  onBack,
  onNext,
  onSkip,
  onSubmit,
  submitLabel,
  onSaveDraft,
  saveDraftLabel,
  isSavingDraft,
}: StepperActionsProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-2 border-t border-(--border)">
      <Button
        variant="outline"
        onPress={onBack}
        isDisabled={isFirst}
        className="!rounded-3xl"
      >
        Back
      </Button>

      <div className="flex gap-3">
        {showSkip && (
          <Button
            variant="ghost"
            onPress={onSkip}
            className="!rounded-3xl"
          >
            Skip
          </Button>
        )}

        {isLast ? (
          <>
            <Button
              variant="primary"
              onPress={onSubmit}
              isDisabled={isNextDisabled || isSubmitting}
              isPending={isSubmitting}
              className="!rounded-3xl"
            >
              {({ isPending }) => (
                <>
                  {isPending ? <Spinner color="current" size="sm" /> : null}
                  {isPending ? "Saving..." : (submitLabel ?? "Submit")}
                </>
              )}
            </Button>
            {onSaveDraft && (
              <Button
                variant="outline"
                onPress={onSaveDraft}
                isDisabled={isSubmitting || isSavingDraft}
                isPending={isSavingDraft}
                className="!rounded-3xl"
              >
                {({ isPending }) => (
                  <>
                    {isPending ? <Spinner color="current" size="sm" /> : null}
                    {isPending ? "Saving..." : (saveDraftLabel ?? "Save Draft")}
                  </>
                )}
              </Button>
            )}
          </>
        ) : (
          <Button
            variant="primary"
            onPress={onNext}
            isDisabled={isNextDisabled}
            className="!rounded-3xl"
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
