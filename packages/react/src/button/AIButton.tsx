import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  useAIAction,
  type AIActionController,
  type AIActionStatus,
  type UseAIActionOptions,
} from "../core/useAIAction";
import { AlertIcon, CheckIcon, RefreshIcon, SparkleIcon, StopIcon, UndoIcon, XIcon } from "./icons";

export interface AIButtonLabels {
  thinking: string;
  streaming: string;
  stop: string;
  accept: string;
  regenerate: string;
  discard: string;
  applied: string;
  undo: string;
  retry: string;
  dismiss: string;
  previewTitle: string;
  noAdapter: string;
}

export const defaultAIButtonLabels: AIButtonLabels = {
  thinking: "Thinking…",
  streaming: "Writing…",
  stop: "Stop generating",
  accept: "Accept",
  regenerate: "Regenerate",
  discard: "Discard",
  applied: "Applied",
  undo: "Undo",
  retry: "Retry",
  dismiss: "Dismiss",
  previewTitle: "AI suggestion",
  noAdapter: "AI is not available",
};

export interface AIButtonPreviewProps {
  text: string;
  status: AIActionStatus;
  action: AIActionController;
}

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onClick" | "onError" | "type"
>;

export interface AIButtonProps extends NativeButtonProps, Omit<UseAIActionOptions, "element"> {
  /** The idle label shown to the user. Defaults to the intent. */
  children?: ReactNode;
  /** Runs before generation. Call `event.preventDefault()` to cancel. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Start generating early: on hover/focus, or when the button scrolls into view. Results are cached. */
  prefetch?: "hover" | "visible" | false;
  /** Let the user edit the suggestion before accepting it. */
  editable?: boolean;
  /** "popover" floats under the button; "inline" pushes content down. Default "popover". */
  panel?: "popover" | "inline";
  /** Custom rendering for the suggestion body. */
  renderPreview?: (props: AIButtonPreviewProps) => ReactNode;
  /** Called on click when no adapter is available — keep the button useful without AI. */
  fallback?: () => void;
  variant?: "solid" | "soft" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Leading icon. Pass `null` to hide. */
  icon?: ReactNode;
  labels?: Partial<AIButtonLabels>;
  /** Class / style for the outer wrapper. Other props go to the `<button>`. */
  wrapperClassName?: string;
  wrapperStyle?: CSSProperties;
}

/** Imperative handle: `ref.current.action.run()` etc. */
export interface AIButtonHandle {
  button: HTMLButtonElement | null;
  action: AIActionController;
}

/**
 * A button you give an intent instead of a handler. It streams a proposal,
 * lets the user accept / edit / regenerate / discard it, and supports undo.
 */
export const AIButton = forwardRef<AIButtonHandle, AIButtonProps>(function AIButton(props, ref) {
  const {
    children,
    intent,
    context,
    system,
    adapter,
    metadata,
    preview = true,
    cache,
    undoTimeout,
    onResult,
    onApply,
    onDiscard,
    onUndo,
    onError,
    onSignal,
    onClick,
    prefetch = false,
    editable = false,
    panel = "popover",
    renderPreview,
    fallback,
    variant = "solid",
    size = "md",
    icon,
    labels: labelOverrides,
    wrapperClassName,
    wrapperStyle,
    className,
    disabled,
    onMouseEnter,
    onFocus,
    ...buttonProps
  } = props;

  const labels = { ...defaultAIButtonLabels, ...labelOverrides };
  const action = useAIAction({
    intent,
    context,
    system,
    adapter,
    metadata,
    preview,
    cache,
    undoTimeout,
    onResult,
    onApply,
    onDiscard,
    onUndo,
    onError,
    onSignal,
    element: "ai-button",
  });
  const { status, text, error, isBusy, canUndo, hasAdapter } = action;

  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [draft, setDraft] = useState("");

  useImperativeHandle(ref, () => ({ button: buttonRef.current, action }), [action]);

  // Keep the editable draft in sync with the latest suggestion.
  useEffect(() => {
    if (status === "review") setDraft(text);
  }, [status, text]);

  // Move focus to "Accept" when a suggestion is ready, if focus was inside this element.
  useEffect(() => {
    if (status !== "review") return;
    const root = rootRef.current;
    if (root && root.contains(document.activeElement) && !editable) acceptRef.current?.focus();
  }, [status, editable]);

  // Prefetch when the button becomes visible.
  useEffect(() => {
    if (prefetch !== "visible" || !rootRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void action.prefetch();
        observer.disconnect();
      }
    });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefetch]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      if (!hasAdapter) {
        fallback?.();
        return;
      }
      if (isBusy) return action.stop();
      if (status === "review") {
        acceptRef.current?.focus();
        return;
      }
      if (status === "applied") return;
      void action.run();
    },
    [onClick, hasAdapter, fallback, isBusy, status, action],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== "Escape") return;
    if (isBusy) {
      event.stopPropagation();
      action.stop();
      buttonRef.current?.focus();
    } else if (status === "review" || status === "error") {
      event.stopPropagation();
      if (status === "review") action.discard();
      else action.reset();
      buttonRef.current?.focus();
    }
  };

  const showPanel = preview !== false && (isBusy || status === "review");
  const showError = status === "error" && error;
  const unavailable = !hasAdapter && !fallback;

  let label: ReactNode = children ?? intent;
  let leading: ReactNode = icon === undefined ? <SparkleIcon /> : icon;
  let ariaLabel: string | undefined;
  if (status === "thinking" || status === "streaming") {
    label = status === "thinking" ? labels.thinking : labels.streaming;
    leading = <span className="ane-spinner" aria-hidden="true" />;
    ariaLabel = labels.stop;
  } else if (status === "applied") {
    label = labels.applied;
    leading = <CheckIcon />;
  }

  return (
    <span
      ref={rootRef}
      className={["ane-ai-button", wrapperClassName].filter(Boolean).join(" ")}
      style={wrapperStyle}
      data-state={status}
      data-panel={panel}
      onKeyDown={handleKeyDown}
    >
      <span className="ane-ai-button__row">
        <button
          {...buttonProps}
          ref={buttonRef}
          type="button"
          className={["ane-btn", className].filter(Boolean).join(" ")}
          data-variant={variant}
          data-size={size}
          data-state={status}
          disabled={disabled || unavailable}
          title={unavailable ? labels.noAdapter : buttonProps.title}
          aria-busy={isBusy || undefined}
          aria-label={ariaLabel ?? buttonProps["aria-label"]}
          aria-expanded={preview !== false ? showPanel : undefined}
          aria-controls={showPanel ? panelId : undefined}
          onClick={handleClick}
          onMouseEnter={(event) => {
            onMouseEnter?.(event);
            if (prefetch === "hover") void action.prefetch();
          }}
          onFocus={(event) => {
            onFocus?.(event);
            if (prefetch === "hover") void action.prefetch();
          }}
        >
          {leading ? <span className="ane-btn__icon">{leading}</span> : null}
          <span className="ane-btn__label">{label}</span>
          {isBusy ? (
            <span className="ane-btn__stop" aria-hidden="true">
              <StopIcon />
            </span>
          ) : null}
        </button>

        {status === "applied" && canUndo ? (
          <button
            type="button"
            className="ane-btn"
            data-variant="ghost"
            data-size={size}
            onClick={() => {
              void action.undo();
              buttonRef.current?.focus();
            }}
          >
            <span className="ane-btn__icon">
              <UndoIcon />
            </span>
            <span className="ane-btn__label">{labels.undo}</span>
          </button>
        ) : null}
      </span>

      {showPanel ? (
        <div
          id={panelId}
          className="ane-panel"
          role="region"
          aria-label={labels.previewTitle}
          aria-busy={isBusy}
          data-state={status}
        >
          <div className="ane-panel__header">
            <span className="ane-badge">
              <SparkleIcon /> {labels.previewTitle}
            </span>
          </div>

          <div className="ane-panel__body" aria-live="polite">
            {status === "thinking" && !text ? (
              <span className="ane-skeleton" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            ) : renderPreview ? (
              renderPreview({ text, status, action })
            ) : editable && status === "review" ? (
              <textarea
                className="ane-panel__editor"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label={`${labels.previewTitle} (editable)`}
                rows={Math.min(10, Math.max(3, draft.split("\n").length + 1))}
                autoFocus
              />
            ) : (
              <p className="ane-panel__text">
                {text}
                {isBusy ? <span className="ane-caret" aria-hidden="true" /> : null}
              </p>
            )}
          </div>

          <div className="ane-panel__actions">
            {isBusy ? (
              <button type="button" className="ane-btn" data-variant="ghost" data-size="sm" onClick={action.stop}>
                <span className="ane-btn__icon">
                  <StopIcon />
                </span>
                <span className="ane-btn__label">{labels.stop}</span>
              </button>
            ) : (
              <>
                <button
                  ref={acceptRef}
                  type="button"
                  className="ane-btn"
                  data-variant="solid"
                  data-size="sm"
                  onClick={() => {
                    void action.apply(editable ? draft : undefined);
                    buttonRef.current?.focus();
                  }}
                >
                  <span className="ane-btn__icon">
                    <CheckIcon />
                  </span>
                  <span className="ane-btn__label">{labels.accept}</span>
                </button>
                <button
                  type="button"
                  className="ane-btn"
                  data-variant="ghost"
                  data-size="sm"
                  onClick={() => void action.regenerate()}
                >
                  <span className="ane-btn__icon">
                    <RefreshIcon />
                  </span>
                  <span className="ane-btn__label">{labels.regenerate}</span>
                </button>
                <button
                  type="button"
                  className="ane-btn"
                  data-variant="ghost"
                  data-size="sm"
                  onClick={() => {
                    action.discard();
                    buttonRef.current?.focus();
                  }}
                >
                  <span className="ane-btn__icon">
                    <XIcon />
                  </span>
                  <span className="ane-btn__label">{labels.discard}</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}

      {showError ? (
        <div className="ane-panel ane-panel--error" role="alert" data-state="error">
          <div className="ane-panel__body">
            <p className="ane-panel__text">
              <AlertIcon /> {error.message}
            </p>
          </div>
          <div className="ane-panel__actions">
            {hasAdapter ? (
              <button type="button" className="ane-btn" data-variant="solid" data-size="sm" onClick={() => void action.run()}>
                <span className="ane-btn__icon">
                  <RefreshIcon />
                </span>
                <span className="ane-btn__label">{labels.retry}</span>
              </button>
            ) : null}
            <button type="button" className="ane-btn" data-variant="ghost" data-size="sm" onClick={action.reset}>
              <span className="ane-btn__label">{labels.dismiss}</span>
            </button>
          </div>
        </div>
      ) : null}
    </span>
  );
});
