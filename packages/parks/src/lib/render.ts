/**
 * Element-override and prop-merging helpers built on `@ui-sdk/react/primitive`.
 *
 * Wraps UI SDK's `renderElement` and `mergeProps` while preserving two
 * contracts relied on by Parks components:
 * 1. State objects project to `data-<kebab>` attributes (booleans render as ""
 *    when true and are omitted when false).
 * 2. Event handlers chain unconditionally (render target first, wrapper
 *    second), so a router link calling `preventDefault()` to handle navigation
 *    still runs a wrapper's `onClick`.
 */

import {
  mergeProps as sdkMergeProps,
  renderElement,
} from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import * as React from "react";

type AnyProps = Record<string, unknown>;
type EventHandler = (...args: unknown[]) => unknown;

function isEventHandler(key: string, value: unknown): value is EventHandler {
  return /^on[A-Z]/u.test(key) && typeof value === "function";
}

function toDataAttr(key: string): string {
  return `data-${key.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`;
}

function isPlainRecord(value: unknown): value is AnyProps {
  return typeof value === "object" && value !== null;
}

/**
 * Merges prop objects left-to-right. Later props win, except `className`,
 * `style`, `ref` (merged via `@ui-sdk/react/primitive`), and event handlers
 * (later runs first, earlier always follows). `undefined` never overwrites.
 */
export function mergeProps<T extends keyof React.JSX.IntrinsicElements = "div">(
  ...sources: readonly (
    | Partial<React.ComponentPropsWithRef<T>>
    | AnyProps
    | undefined
  )[]
): AnyProps {
  const result: AnyProps = {};
  for (const source of sources) {
    if (!source) {
      continue;
    }
    for (const [key, value] of Object.entries(source)) {
      if (value === undefined) {
        continue;
      }
      const earlier = result[key];
      if (earlier === undefined) {
        result[key] = value;
      } else if (isEventHandler(key, earlier) && isEventHandler(key, value)) {
        result[key] = (...args: unknown[]) => {
          const returned = value(...args);
          earlier(...args);
          return returned;
        };
      } else if (key === "className" || key === "style" || key === "ref") {
        const merged = sdkMergeProps({ [key]: earlier }, { [key]: value });
        result[key] = merged[key];
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

export type RenderComponentProps<
  T extends keyof React.JSX.IntrinsicElements,
  State extends Record<string, unknown> = Record<string, unknown>,
> = Omit<React.ComponentPropsWithRef<T>, "className" | "style"> & {
  className?: string | ((state: State) => string | undefined);
  style?:
    | React.CSSProperties
    | ((state: State) => React.CSSProperties | undefined);
  render?: RenderProp<State>;
};

export type RenderComponentOptions<
  T extends keyof React.JSX.IntrinsicElements,
  State extends Record<string, unknown> = Record<string, unknown>,
> = {
  defaultTagName: T;
  props?: AnyProps;
  render?: RenderProp<State>;
  ref?: React.Ref<unknown>;
  state?: State;
};

/**
 * Renders `defaultTagName` or composes `render` (an element or render function)
 * with merged props, refs, and `data-*` state attributes.
 */
export function renderComponent<
  T extends keyof React.JSX.IntrinsicElements,
  State extends Record<string, unknown> = Record<string, unknown>,
>({
  defaultTagName,
  props = {},
  render,
  ref,
  state,
}: RenderComponentOptions<T, State>): React.ReactElement {
  const resolvedState: Record<string, unknown> = state ?? {};
  const dataAttrs: AnyProps = {};
  if (state) {
    for (const [key, value] of Object.entries(state)) {
      const attr = toDataAttr(key);
      if (attr in props) {
        continue;
      }
      if (typeof value === "boolean") {
        if (value) {
          dataAttrs[attr] = "";
        }
      } else if (value !== undefined && value !== null) {
        dataAttrs[attr] = String(value);
      }
    }
  }

  let resolvedProps = mergeProps(dataAttrs, props, ref ? { ref } : undefined);

  if (typeof resolvedProps.className === "function") {
    resolvedProps = {
      ...resolvedProps,
      className: resolvedProps.className(resolvedState),
    };
  }
  if (typeof resolvedProps.style === "function") {
    resolvedProps = {
      ...resolvedProps,
      style: resolvedProps.style(resolvedState),
    };
  }
  if (typeof resolvedProps.children === "function") {
    resolvedProps = {
      ...resolvedProps,
      children: resolvedProps.children(resolvedState),
    };
  }

  if (React.isValidElement(render)) {
    const targetProps = isPlainRecord(render.props) ? render.props : {};
    return React.cloneElement(render, mergeProps(resolvedProps, targetProps));
  }

  return renderElement(defaultTagName, resolvedProps, render, state);
}

export type { RenderProp } from "@ui-sdk/react/primitive";
