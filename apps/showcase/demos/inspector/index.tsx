import { InspectorApp } from "./app";
import { loadInspectorData } from "./data";

/** Server entry: reads the shipped stylesheets at build time. */
export function ThemeInspector() {
  return <InspectorApp data={loadInspectorData()} />;
}
