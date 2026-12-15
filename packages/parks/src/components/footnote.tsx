import * as React from "react";

import { cnState } from "#lib/utils";

/** Fine print for a section or action. Place directly in CardContent to follow its text column. */
function Footnote({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="footnote"
      className={cnState(
        "text-xs leading-normal text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export { Footnote };
