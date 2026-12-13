/**
 * The shared outer target for Checkbox, RadioGroupItem and Switch. It expands
 * their pointer target, draws keyboard and invalid rings, and yields the ring
 * to a wrapping FieldLabel choice card. Each control owns its shape,
 * selection, indicator and disabled behavior.
 */
export const choiceTarget =
  "relative outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:focus-ring aria-invalid:invalid-ring group-has-[:focus-visible]/field-label:focus-visible:ring-0";
