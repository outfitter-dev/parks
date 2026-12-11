/**
 * Verifies mixed-stack overlay coexistence between Parks UI SDK overlays and
 * directly imported Base UI overlays in both nesting orders (PARK-53).
 *
 *   bun run check:coexistence
 */
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

import { chromium } from "playwright-core";
import type { Locator } from "playwright-core";

import { waitHydrated } from "./wait-hydrated";

const repo = path.join(import.meta.dirname, "..");

const fixtureSource = `
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { useState } from "react";
import { createRoot } from "react-dom/client";

import { Button } from "${path.join(repo, "packages/parks/src/components/button.tsx")}";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "${path.join(repo, "packages/parks/src/components/combobox.tsx")}";
import {
  Dialog as ParksDialog,
  DialogContent as ParksDialogContent,
  DialogDescription as ParksDialogDescription,
  DialogHeader as ParksDialogHeader,
  DialogTitle as ParksDialogTitle,
  DialogTrigger as ParksDialogTrigger,
} from "${path.join(repo, "packages/parks/src/components/dialog.tsx")}";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "${path.join(repo, "packages/parks/src/components/dropdown-menu.tsx")}";
import {
  Popover as ParksPopover,
  PopoverContent as ParksPopoverContent,
  PopoverTrigger as ParksPopoverTrigger,
} from "${path.join(repo, "packages/parks/src/components/popover.tsx")}";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "${path.join(repo, "packages/parks/src/components/select.tsx")}";

function App() {
  const [baseDialogHost, setBaseDialogHost] = useState<HTMLDivElement | null>(null);
  return (
    <main style={{ padding: 24, display: "flex", gap: 16 }}>
      <BaseDialog.Root>
        <BaseDialog.Trigger>Open Base UI Dialog</BaseDialog.Trigger>
        <BaseDialog.Portal>
          <BaseDialog.Backdrop style={{ position: "fixed", inset: 0, zIndex: 10 }} />
          <BaseDialog.Popup
            ref={setBaseDialogHost}
            aria-label="Base UI outer dialog"
            style={{ position: "fixed", inset: 40, zIndex: 20, padding: 24, background: "#fff" }}
          >
            <BaseDialog.Title>Base UI outer dialog</BaseDialog.Title>
            <p>Base UI dialog body</p>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button type="button" />}>
                Parks Menu
              </DropdownMenuTrigger>
              <DropdownMenuContent
                container={baseDialogHost ?? undefined}
                style={{ position: "fixed", top: 120, left: 120, zIndex: 60, background: "#fff" }}
              >
                <DropdownMenuItem>Parks Menu Action</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ParksPopover>
              <ParksPopoverTrigger render={<Button type="button" />}>
                Parks Popover
              </ParksPopoverTrigger>
              <ParksPopoverContent
                container={baseDialogHost ?? undefined}
                style={{ position: "fixed", top: 120, left: 240, zIndex: 60, background: "#fff" }}
              >
                <button type="button">Inside Parks Popover</button>
              </ParksPopoverContent>
            </ParksPopover>
            <Select defaultValue="alpine" items={[{ value: "alpine", label: "Alpine" }, { value: "canyon", label: "Canyon" }]}>
              <SelectTrigger aria-label="Parks Select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                container={baseDialogHost ?? undefined}
                style={{ position: "fixed", top: 120, left: 360, zIndex: 60, background: "#fff" }}
              >
                <SelectItem value="alpine">Alpine</SelectItem>
                <SelectItem value="canyon">Canyon</SelectItem>
              </SelectContent>
            </Select>
            <Combobox>
              <ComboboxInput aria-label="Parks Combobox" placeholder="Pick a tree" />
              <ComboboxContent
                container={baseDialogHost ?? undefined}
                style={{ position: "fixed", top: 180, left: 120, zIndex: 60, background: "#fff" }}
              >
                <ComboboxList>
                  <ComboboxItem value="Cedar">Cedar</ComboboxItem>
                  <ComboboxItem value="Pine">Pine</ComboboxItem>
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>

      <ParksDialog>
        <ParksDialogTrigger render={<Button type="button" />}>
          Open Parks Dialog
        </ParksDialogTrigger>
        <ParksDialogContent>
          <ParksDialogHeader>
            <ParksDialogTitle>Parks outer dialog</ParksDialogTitle>
            <ParksDialogDescription>Parks dialog body</ParksDialogDescription>
          </ParksDialogHeader>
          <BaseMenu.Root>
            <BaseMenu.Trigger>Base UI Menu</BaseMenu.Trigger>
            <BaseMenu.Portal>
              <BaseMenu.Positioner>
                <BaseMenu.Popup>
                  <BaseMenu.Item>Base UI Menu Action</BaseMenu.Item>
                </BaseMenu.Popup>
              </BaseMenu.Positioner>
            </BaseMenu.Portal>
          </BaseMenu.Root>
          <BasePopover.Root>
            <BasePopover.Trigger>Base UI Popover</BasePopover.Trigger>
            <BasePopover.Portal>
              <BasePopover.Positioner>
                <BasePopover.Popup>
                  <button type="button">Inside Base UI Popover</button>
                </BasePopover.Popup>
              </BasePopover.Positioner>
            </BasePopover.Portal>
          </BasePopover.Root>
        </ParksDialogContent>
      </ParksDialog>
    </main>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<App />);
}
`;

async function assertFocused(locator: Locator, label: string) {
  await locator
    .and(locator.page().locator(":focus"))
    .waitFor({ timeout: 3000 })
    .catch(async () => {
      const active = await locator.page().evaluate(() => ({
        tag: document.activeElement?.tagName,
        text: document.activeElement?.textContent?.slice(0, 60),
        role: document.activeElement?.getAttribute("role"),
        dialogs: document.querySelectorAll('[role="dialog"]').length,
      }));
      throw new Error(`${label} — activeElement=${JSON.stringify(active)}`);
    });
  const focused = await locator.evaluate((el) => el === document.activeElement);
  if (!focused) {
    const active = await locator.page().evaluate(() => ({
      tag: document.activeElement?.tagName,
      text: document.activeElement?.textContent?.slice(0, 60),
      role: document.activeElement?.getAttribute("role"),
      dialogs: document.querySelectorAll('[role="dialog"]').length,
    }));
    throw new Error(
      `${label} (lost focus after waitFor) — activeElement=${JSON.stringify(active)}`
    );
  }
}

const cacheDir = path.join(repo, "node_modules/.cache");
mkdirSync(cacheDir, { recursive: true });
const work = mkdtempSync(path.join(cacheDir, "parks-coexistence-"));
const entry = path.join(work, "entry.tsx");
writeFileSync(entry, fixtureSource);

try {
  const outFile = path.join(work, "app.js");
  const build = spawnSync(
    "bun",
    [
      "build",
      entry,
      "--target=browser",
      "--format=esm",
      "--conditions=bun",
      "--outfile",
      outFile,
    ],
    { cwd: repo, encoding: "utf8" }
  );
  if (build.status !== 0) {
    throw new Error(
      `Failed to bundle coexistence fixture:\n${build.stdout}${build.stderr}`
    );
  }
  const js = readFileSync(outFile, "utf8");
  const html = `<!doctype html><html><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`;

  const server = createServer((req, res) => {
    if (req.url === "/app.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(js);
      return;
    }
    res.setHeader("Content-Type", "text/html");
    res.end(html);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}`;

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.goto(url, { waitUntil: "load" });
    await waitHydrated(page);

    // Order A: Base UI Dialog outer -> Parks Menu, Popover, Select inner
    const openBase = page.getByRole("button", { name: "Open Base UI Dialog" });
    await openBase.click();
    const baseDialog = page.getByRole("dialog", {
      name: "Base UI outer dialog",
    });
    await baseDialog.waitFor();

    const parksMenuTrigger = page.getByRole("button", { name: "Parks Menu" });
    await parksMenuTrigger.focus();
    await parksMenuTrigger.press("Enter");
    const parksMenuItem = page.getByRole("menuitem", {
      name: "Parks Menu Action",
    });
    await assertFocused(
      parksMenuItem,
      "Opening Parks Menu moves focus into the menu item"
    );
    await page.keyboard.press("Escape");
    await parksMenuItem.waitFor({ state: "hidden" });
    await baseDialog.waitFor();
    await assertFocused(
      parksMenuTrigger,
      "Escape from inner Parks Menu keeps Base UI Dialog open and restores trigger focus"
    );

    const parksSelect = page.getByRole("combobox", { name: "Parks Select" });
    await parksSelect.click();
    const alpineOption = page.getByRole("option", { name: "Alpine" });
    await assertFocused(
      alpineOption,
      "Opening Parks Select moves focus to the selected option"
    );
    await page.keyboard.press("Escape");
    await alpineOption.waitFor({ state: "hidden" });
    await baseDialog.waitFor();
    await assertFocused(
      parksSelect,
      "Escape from inner Parks Select keeps Base UI Dialog open and restores trigger focus"
    );

    const parksPopoverTrigger = page.getByRole("button", {
      name: "Parks Popover",
    });
    await parksPopoverTrigger.click();
    const insideParksPopover = page.getByRole("button", {
      name: "Inside Parks Popover",
    });
    await assertFocused(
      insideParksPopover,
      "Opening Parks Popover moves focus inside the popover"
    );
    await page.keyboard.press("Escape");
    await insideParksPopover.waitFor({ state: "hidden" });
    await baseDialog.waitFor();
    await assertFocused(
      parksPopoverTrigger,
      "Escape from inner Parks Popover keeps Base UI Dialog open and restores trigger focus"
    );

    // Outside click inside Base UI Dialog dismisses inner Parks Popover without closing outer dialog
    await parksPopoverTrigger.click();
    await assertFocused(
      insideParksPopover,
      "Re-opening Parks Popover focuses its content"
    );
    await page.getByText("Base UI dialog body").click();
    await insideParksPopover.waitFor({ state: "hidden" });
    await baseDialog.waitFor();

    const parksCombobox = page.getByRole("combobox", {
      name: "Parks Combobox",
    });
    await page.getByRole("button", { name: "Show options" }).click();
    await parksCombobox.fill("Ced");
    const cedarOption = page.getByRole("option", { name: "Cedar" });
    await cedarOption.waitFor();
    await assertFocused(
      parksCombobox,
      "Filtering Parks Combobox keeps focus in the input"
    );
    await page.keyboard.press("Escape");
    await cedarOption.waitFor({ state: "hidden" });
    await baseDialog.waitFor();
    await assertFocused(
      parksCombobox,
      "Escape from expanded Parks Combobox closes the list while keeping Base UI Dialog open"
    );

    await page.keyboard.press("Escape");
    await baseDialog.waitFor({ state: "hidden" });
    await assertFocused(
      openBase,
      "Second Escape closes outer Base UI Dialog and restores page trigger focus"
    );

    // Order B: Parks Dialog outer -> Base UI Menu, Popover inner
    const openParks = page.getByRole("button", { name: "Open Parks Dialog" });
    await openParks.click();
    const parksDialog = page.getByRole("dialog", {
      name: "Parks outer dialog",
    });
    await parksDialog.waitFor();

    const baseMenuTrigger = page.getByRole("button", { name: "Base UI Menu" });
    await baseMenuTrigger.click();
    const baseMenuItem = page.getByRole("menuitem", {
      name: "Base UI Menu Action",
    });
    await baseMenuItem.waitFor();
    await page.keyboard.press("Escape");
    await baseMenuItem.waitFor({ state: "hidden" });
    await parksDialog.waitFor();
    await assertFocused(
      baseMenuTrigger,
      "Escape from inner Base UI Menu keeps Parks Dialog open and restores trigger focus"
    );

    const basePopoverTrigger = page.getByRole("button", {
      name: "Base UI Popover",
    });
    await basePopoverTrigger.click();
    const insideBasePopover = page.getByRole("button", {
      name: "Inside Base UI Popover",
    });
    await insideBasePopover.waitFor();
    await page.keyboard.press("Escape");
    await insideBasePopover.waitFor({ state: "hidden" });
    await parksDialog.waitFor();
    await assertFocused(
      basePopoverTrigger,
      "Escape from inner Base UI Popover keeps Parks Dialog open and restores trigger focus"
    );

    // Outside click inside Parks Dialog dismisses inner Base UI Popover without closing outer dialog
    await basePopoverTrigger.click();
    await insideBasePopover.waitFor();
    await page.getByText("Parks dialog body").click();
    await insideBasePopover.waitFor({ state: "hidden" });
    await parksDialog.waitFor();

    await page.keyboard.press("Escape");
    await parksDialog.waitFor({ state: "hidden" });
    await assertFocused(
      openParks,
      "Second Escape closes outer Parks Dialog and restores page trigger focus"
    );

    assert.deepEqual(errors, []);
    console.log(
      "Overlay coexistence: both nesting orders (Base UI <-> Parks UI SDK) passed focus, Escape isolation, and dismissal."
    );
  } finally {
    await browser.close();
    server.close();
  }
} finally {
  rmSync(work, { force: true, recursive: true });
}
