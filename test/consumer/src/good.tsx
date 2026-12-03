import { Button } from "@outfitter/parks/components/button";
import { ButtonGroup } from "@outfitter/parks/components/button-group";

// A component an app might write: roles and the Tailwind scale only.
export function Notice() {
  return (
    <p className="bg-muted text-muted-foreground rounded-md p-3">Saved.</p>
  );
}

export function Quantity() {
  return (
    <ButtonGroup aria-label="Quantity">
      <Button variant="outline">Minus</Button>
      <Button variant="outline">Plus</Button>
    </ButtonGroup>
  );
}
