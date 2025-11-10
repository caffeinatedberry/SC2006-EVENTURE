import SVG from "../SVG";
import React from "react";
import { Loader } from "@/components/ui/Loader";

export type ErrorProps = {
  // optional retry handler, if provided, a "Try again" btn will be shown
  onRetry?: () => void;
  // main short error message shown prominently
  title?: React.ReactNode;
  // more detailed error information (can be a string or an Error object)
  details?: string | Error | null;
  // optional children slot for extra controls or contextual UI
  children?: React.ReactNode;
  // whether to show the retry progress (disables btn & shows spinner)
  isRetrying?: boolean;
  // optional label override for the retry btn
  retryLabel?: string;
  // extra classes to apply
  className?: string;
};

const Oops: React.FC<ErrorProps> = ({
  onRetry,
  title = "Something went wrong while processing your request. Please try again later.",
  details = null,
  children,
  isRetrying = false,
  retryLabel = "Try again",
  className = "",
}) => {
  const detailsText =
    details instanceof Error
      ? details.message
      : typeof details === "string"
      ? details
      : null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-lg border border-destructive/20 bg-destructive/5 text-destructive justify-self-center h-fit w-fit p-4 mx-10 text-center ${className}`}
    >
      <div className="grid auto-rows-[auto_1fr] gap-4">
        <div className="h-12 w-12 mt-4 justify-self-center">
          <SVG icon="break" className="fill-destructive" />
        </div>

        <div className="grid auto-rows-[auto_1fr]">
          <p className="text-2xl/12 font-medium">Oops!</p>
          <p className="text-md/6 whitespace-pre-wrap">{title}</p>
          {detailsText ? (
            <p className="mt-1 text-sm text-destructive/80 break-words whitespace-pre-wrap">
              {detailsText}
            </p>
          ) : null}
        </div>
        <div className="w-full">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              aria-busy={isRetrying}
              className="group/btn relative block uppercase py-2 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
            >
              {isRetrying ? (
                <Loader size={"small"} colour={"background"} className={""} />
              ) : <span>{retryLabel}</span>}
            </button>
          ) : null}

          {children ? <div className="ml-0">{children}</div> : null}
        </div>
      </div>
    </div>
  );
};

export { Oops };
