import type { ComponentType } from "react";

import { BreadcrumbDemo } from "./breadcrumb";
import { ButtonDemo } from "./button";
import {
  BadgeDemo,
  CardDemo,
  FeedbackDemo,
  InputsDemo,
  LayoutDemo,
  MenusDemo,
  TableDemo,
  TabsDemo,
} from "./components";
import {
  AdminComposition,
  AgentsComposition,
  NeedsYouComposition,
  SignInComposition,
} from "./compositions";
import {
  AttachmentDemo,
  ProseDemo,
  QuestionnaireDemo,
  ResizableDemo,
  TraceDemo,
} from "./content";
import { DataTableDemo } from "./data-table";
import { DisclosureDemo, GroupsDemo } from "./disclosure";
import { ChatExample } from "./examples/chat";
import { CheckoutExample } from "./examples/checkout";
import { DashboardExample } from "./examples/dashboard";
import { FeedExample } from "./examples/feed";
import { InboxExample } from "./examples/inbox";
import { SettingsExample } from "./examples/settings";
import { FormsDemo } from "./forms";
import { HeadersDemo } from "./headers";
import { IconsDemo } from "./icons";
import { ThemeInspector } from "./inspector";
import { OverlaysDemo } from "./overlays";
import { ParticipantMessagesDemo } from "./participant-messages";
import { AnswerQuestionPattern } from "./patterns/answer-question";
import { ApproveRequestPattern } from "./patterns/approve-request";
import { EditSettingsPattern } from "./patterns/edit-settings";
import { FilterListPattern } from "./patterns/filter-list";
import { ManageCollectionPattern } from "./patterns/manage-collection";
import { ColorDemo, ShapeDemo, TypeDemo } from "./primitives";
import { SpacingDemo } from "./spacing";
import { InstallDemo, RegistryDemo } from "./start";
import { AssistantSurface } from "./surfaces/assistant";
import { BlogSurface } from "./surfaces/blog";
import { BoardSurface } from "./surfaces/board";
import { DocsSurface } from "./surfaces/docs";
import { SkillsetSurface } from "./surfaces/skillset";
import { TrailsSurface } from "./surfaces/trails";

/** Keyed by `section/slug` from lib/nav.ts. */
export const demos: Record<string, ComponentType> = {
  "start/install": InstallDemo,
  "start/registry": RegistryDemo,
  "patterns/approve-request": ApproveRequestPattern,
  "patterns/edit-settings": EditSettingsPattern,
  "patterns/answer-question": AnswerQuestionPattern,
  "patterns/filter-list": FilterListPattern,
  "patterns/manage-collection": ManageCollectionPattern,
  "examples/chat": ChatExample,
  "examples/feed": FeedExample,
  "examples/dashboard": DashboardExample,
  "examples/inbox": InboxExample,
  "examples/settings": SettingsExample,
  "examples/checkout": CheckoutExample,
  "compositions/needs-you": NeedsYouComposition,
  "compositions/agents": AgentsComposition,
  "compositions/admin": AdminComposition,
  "compositions/sign-in": SignInComposition,
  "surfaces/board": BoardSurface,
  "surfaces/assistant": AssistantSurface,
  "surfaces/skillset": SkillsetSurface,
  "surfaces/trails": TrailsSurface,
  "surfaces/docs": DocsSurface,
  "surfaces/blog": BlogSurface,
  "components/button": ButtonDemo,
  "components/badge": BadgeDemo,
  "components/spacing": SpacingDemo,
  "components/breadcrumb": BreadcrumbDemo,
  "components/card": CardDemo,
  "components/headers": HeadersDemo,
  "components/inputs": InputsDemo,
  "components/forms": FormsDemo,
  "components/tabs": TabsDemo,
  "components/menus": MenusDemo,
  "components/overlays": OverlaysDemo,
  "components/table": TableDemo,
  "components/data-table": DataTableDemo,
  "components/questionnaire": QuestionnaireDemo,
  "components/trace": () => (
    <>
      <ParticipantMessagesDemo />
      <TraceDemo />
    </>
  ),
  "components/attachment": AttachmentDemo,
  "components/resizable": ResizableDemo,
  "components/prose": ProseDemo,
  "components/feedback": FeedbackDemo,
  "components/layout": LayoutDemo,
  "components/disclosure": DisclosureDemo,
  "components/groups": GroupsDemo,
  "primitives/color": ColorDemo,
  "primitives/type": TypeDemo,
  "primitives/shape": ShapeDemo,
  "primitives/icons": IconsDemo,
  "primitives/inspector": ThemeInspector,
};
