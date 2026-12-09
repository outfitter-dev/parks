import { Avatar, AvatarFallback } from "@outfitter/parks/components/avatar";
import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardLead,
  CardMeta,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Mark } from "@outfitter/parks/components/mark";
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderDescription,
  SectionHeaderLead,
  SectionHeaderMeta,
  SectionHeaderTitle,
} from "@outfitter/parks/components/section-header";
import { ArrowRightIcon } from "@solar-icons/react/linear/arrow-right";

import { Specimen } from "./kit";

export function HeadersDemo() {
  return (
    <>
      <Specimen title="Section heading" className="block">
        <SectionHeader>
          <SectionHeaderTitle render={<h3 />}>
            Upcoming departures
          </SectionHeaderTitle>
        </SectionHeader>
      </Specimen>
      <Specimen title="Description and action" className="block">
        <SectionHeader className="max-w-md">
          <SectionHeaderTitle render={<h3 />}>Trail reports</SectionHeaderTitle>
          <SectionHeaderDescription>
            Updates from the ranger desk.
          </SectionHeaderDescription>
          <SectionHeaderAction>
            <Button
              size="sm"
              variant="secondary"
              render={<a href="/examples/inbox" />}
            >
              View inbox
            </Button>
          </SectionHeaderAction>
        </SectionHeader>
      </Specimen>
      <Specimen
        title="Detail header"
        note="A larger title with a leading avatar, a title badge, description, metadata, and an icon action."
        className="block"
      >
        <SectionHeader size="lg" className="max-w-md">
          <SectionHeaderLead>
            <Avatar>
              <AvatarFallback>ZD</AvatarFallback>
            </Avatar>
          </SectionHeaderLead>
          <SectionHeaderTitle render={<h3 />}>
            Zion <Badge tone="success">Open</Badge>
          </SectionHeaderTitle>
          <SectionHeaderDescription>Ranger desk</SectionHeaderDescription>
          <SectionHeaderMeta>
            <time dateTime="09:41">9:41</time>
          </SectionHeaderMeta>
          <SectionHeaderAction>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Open the ranger desk inbox"
              render={<a href="/examples/inbox" />}
            >
              <ArrowRightIcon />
            </Button>
          </SectionHeaderAction>
        </SectionHeader>
      </Specimen>
      <Specimen
        title="Overline label"
        note="text-ui-label is the uppercase tracked primitive for a quiet category kicker above a title or column labels in a dense spec block. Use SectionHeader for page sections and GroupLabel for lists and menus."
        className="block"
      >
        <div className="grid max-w-md gap-6">
          <div>
            <p className="text-ui-label text-muted-foreground mb-1">
              Field report
            </p>
            <SectionHeader>
              <SectionHeaderTitle render={<h3 />}>
                Cascade Pass
              </SectionHeaderTitle>
              <SectionHeaderDescription>
                Snow line sits at 5,200 ft; switchbacks are clear.
              </SectionHeaderDescription>
            </SectionHeader>
          </div>
          <dl className="border-border-muted grid grid-cols-3 gap-4 border-t pt-4">
            <div>
              <dt className="text-ui-label text-muted-foreground">Region</dt>
              <dd className="mt-1 text-sm font-medium">North Cascades</dd>
            </div>
            <div>
              <dt className="text-ui-label text-muted-foreground">Elevation</dt>
              <dd className="mt-1 text-sm font-medium tabular-nums">
                5,392 ft
              </dd>
            </div>
            <div>
              <dt className="text-ui-label text-muted-foreground">Access</dt>
              <dd className="mt-1 text-sm font-medium">Permit required</dd>
            </div>
          </dl>
        </div>
      </Specimen>
      <Specimen
        title="Card header"
        note="The same slots inside a card, where the frame sets the corner insets."
        className="block"
      >
        <Card className="max-w-md">
          <CardHeader>
            <CardLead>
              <Mark size="lg">Z</Mark>
            </CardLead>
            <CardTitle render={<h3 />}>Zion alerts</CardTitle>
            <CardDescription>Trail conditions and closures.</CardDescription>
            <CardMeta>3 new</CardMeta>
            <CardAction>
              <Button render={<a href="/examples/inbox" />}>Open</Button>
            </CardAction>
          </CardHeader>
        </Card>
      </Specimen>
    </>
  );
}
