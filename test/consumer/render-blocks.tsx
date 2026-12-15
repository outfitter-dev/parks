// Renders every registry block, copied into the app at its target path the
// way `shadcn add @outfitter/<block>` would, against the packed package.
import { renderToStaticMarkup } from "react-dom/server";

import { AppFrame, PageBar } from "./components/parks/app-shell/app-shell";
import {
  SidebarPanel,
  SidebarRail,
} from "./components/parks/app-shell/app-sidebar";
import type { AppNavigation } from "./components/parks/app-shell/app-sidebar";
import { TopBarFrame } from "./components/parks/app-shell/top-bar";
import { CodeBlock } from "./components/parks/code-block/code-block";
import { QuestionnaireQueue } from "./components/parks/questionnaire-queue/questionnaire-queue";
import { QuestionnaireForm } from "./components/parks/questionnaire/questionnaire";

const options = [
  {
    label: "Approve",
    detail: "Merge when the last check passes.",
    recommended: true,
  },
  { label: "Hold", detail: "Leave it open to look at." },
];

const Icon = () => <svg />;
const linked: AppNavigation = {
  name: "Sequoia",
  mark: "S",
  items: [
    {
      id: "home",
      label: "Home",
      icon: Icon,
      solid: Icon,
      href: "/home",
    },
    {
      id: "admin",
      label: "Admin",
      icon: Icon,
      solid: Icon,
      href: "/admin",
    },
  ],
  section: <p>Saved trails</p>,
  footerItems: [
    { id: "help", label: "Help", icon: Icon, solid: Icon, href: "/help" },
  ],
  account: "Muir",
  accountHref: "/account",
  search: false,
  link: (props) => <a data-app-link="" {...props} />,
};

// [block, rendered HTML, text it must contain, text it must not contain]
const renders: [string, string, string[], string[]?][] = [
  [
    "questionnaire",
    renderToStaticMarkup(
      <QuestionnaireForm
        name="canonical"
        question="Which trail?"
        options={options}
        layout="tray"
        shortcuts="letters"
      />
    ),
    ["Which trail?", "Recommended", 'data-slot="card"'],
  ],
  [
    "questionnaire-queue",
    renderToStaticMarkup(<QuestionnaireQueue title="Questions" asks={[]} />),
    ["Questions", "Nothing waiting"],
  ],
  [
    "questionnaire-queue with answers",
    renderToStaticMarkup(
      <QuestionnaireQueue
        title="Needs you"
        answers={{ a1: ["Approve"] }}
        asks={[
          {
            id: "a1",
            title: "Merge sequoia#47 once checks pass?",
            from: "Mardy",
            source: "sequoia",
            age: "4 min",
            options,
          },
          {
            id: "a2",
            title: "Which runner should the check use?",
            from: "Bartram",
            age: "1 hr",
          },
        ]}
      />
    ),
    ["Needs you", "Mardy", "Bartram", "Answered", 'data-checked=""'],
  ],
  [
    "code-block",
    renderToStaticMarkup(
      <CodeBlock
        code="bun add @outfitter/parks"
        label="Install"
        language="bash"
      />
    ),
    ["Install", "Copy"],
  ],
  [
    "app-shell top bar",
    renderToStaticMarkup(
      <TopBarFrame
        navigation={linked}
        place="home"
        search={<input aria-label="Search places" />}
        actions={<button type="button">Account</button>}
      >
        <h1>Home</h1>
      </TopBarFrame>
    ),
    ["Sequoia", "Main", "Search places", "Account", 'aria-current="page"'],
  ],
  [
    "app-shell",
    renderToStaticMarkup(
      <AppFrame
        navigation={{ name: "Sequoia", mark: "S", items: [] }}
        place="home"
      >
        <PageBar title="Home" />
      </AppFrame>
    ),
    ['data-shell="inset"', "Sequoia", "Home"],
  ],
  [
    "app-shell links",
    // Renders both the docked sidebar and the collapsed rail.
    renderToStaticMarkup(
      <AppFrame navigation={linked} place="home" className="min-h-svh">
        <PageBar title="Home" />
      </AppFrame>
    ),
    [
      'data-app-link="" href="/home"',
      'data-app-link="" href="/admin"',
      'data-app-link="" href="/account"',
      'data-app-link="" href="/help"',
      "min-h-svh",
    ],
    ["Search", 'href="#"', "min-h-160"],
  ],
  [
    "app-shell panel links",
    renderToStaticMarkup(
      <SidebarPanel
        navigation={linked}
        place="home"
        onHide={() => {}}
        hideAt="end"
      />
    ),
    [
      'data-app-link="" href="/home"',
      'data-app-link="" href="/admin"',
      'data-app-link="" href="/account"',
      'data-app-link="" href="/help"',
    ],
    ["Search", 'href="#"'],
  ],
  [
    "app-shell rail links",
    renderToStaticMarkup(
      <SidebarRail
        navigation={linked}
        place="home"
        gutter={8}
        anchor={{ current: null }}
        onDock={() => {}}
      />
    ),
    [
      'data-app-link="" href="/home"',
      'data-app-link="" href="/admin"',
      'data-app-link="" href="/account"',
      'data-app-link="" href="/help"',
    ],
    ["Search", 'href="#"'],
  ],
];

let failed = false;
for (const [name, html, expected, absent = []] of renders) {
  const missing = expected.filter((text) => !html.includes(text));
  if (missing.length > 0) {
    failed = true;
    console.error(`${name} block render is missing ${missing.join(", ")}`);
  }
  const present = absent.filter((text) => html.includes(text));
  if (present.length > 0) {
    failed = true;
    console.error(
      `${name} block render should not contain ${present.join(", ")}`
    );
  }
}
if (failed) {
  process.exit(1);
}
console.log(`blocks ok (${renders.map(([name]) => name).join(", ")})`);
