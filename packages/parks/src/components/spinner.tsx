import { RefreshIcon } from "@solar-icons/react/linear/refresh";

import { cnState } from "#lib/utils";

type SpinnerProps = React.ComponentProps<"svg"> & {
  /** Names a standalone status; leave unset when surrounding text names the work. */
  label?: string;
};

function Spinner({ className, label, ...props }: SpinnerProps) {
  return (
    <RefreshIcon
      data-slot="spinner"
      {...(label
        ? { role: "status", "aria-label": label }
        : { "aria-hidden": true })}
      className={cnState("size-4 motion-safe:animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
