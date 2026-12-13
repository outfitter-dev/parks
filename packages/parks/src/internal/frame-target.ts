/**
 * The primary link or button inside a Card or Item. With data-stretch, its
 * pseudo-element fills the owning frame while keyboard focus moves to that
 * frame's ring. Card and Item keep their own text layout and ring strength.
 */
export const frameTarget =
  "rounded-xs text-inherit underline-offset-4 outline-focus-ring enabled:cursor-pointer enabled:hover:underline [a]:cursor-pointer [a]:hover:underline focus-visible:focus-outline disabled:opacity-50 data-stretch:after:absolute data-stretch:after:inset-0 data-stretch:after:rounded-[inherit] data-stretch:focus-visible:outline-none";
