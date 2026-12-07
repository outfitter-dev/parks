import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import { Textarea } from "@outfitter/parks/components/textarea";
import type { ReactNode } from "react";

export function TextFieldExamples({ children }: { children?: ReactNode }) {
  return (
    <FieldGroup className="max-w-md">
      <Field>
        <FieldLabel>Agent name</FieldLabel>
        <Input placeholder="mardy" />
        <FieldDescription>Lowercase, used in mentions.</FieldDescription>
      </Field>
      <Field invalid>
        <FieldLabel>Webhook URL</FieldLabel>
        <Input defaultValue="http://not-https.example" />
        <FieldError>Use an https URL.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Note</FieldLabel>
        <Textarea placeholder="What this agent is for" />
      </Field>
      {children}
    </FieldGroup>
  );
}
