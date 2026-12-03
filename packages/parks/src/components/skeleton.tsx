import { cnState } from "#lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cnState(
        "rounded-md bg-muted motion-safe:animate-pulse",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
