"use client";

import { Prose } from "@outfitter/parks/components/prose";
import Link from "next/link";

import { Specimen } from "../kit";
import { PermitCollection } from "./permit-collection";

export function ManageCollectionPattern() {
  return (
    <div>
      <div className="max-w-5xl">
        <Specimen
          title="Backcountry permits"
          note="Notes for Kenai Fjords load slowly; open another permit while they load. Changes stay on this page, and Reset starts over."
        >
          <PermitCollection />
        </Specimen>
      </div>
      <Prose className="max-w-2xl">
        <h2>When to use a collection</h2>
        <p>
          Use this pattern when people find records, act on several at once and
          open one to read it. For a list people only narrow, use{" "}
          <Link href="/patterns/filter-list">Filter a list</Link>. For a dense
          table of many columns, use the{" "}
          <Link href="/components/data-table">Data table</Link>.
        </p>
        <h2>Who owns which state</h2>
        <p>
          The list owns the search, status filter, sort and selection. The
          detail pane owns only which permit is open and its loaded notes. The
          app owns the permits themselves and every change to them: an action
          names the permits it changes, and only a confirmed result changes
          them.
        </p>
        <p>
          Selection follows what is visible. A selected permit that a filter
          hides is deselected, so a bulk action never touches a record nobody
          can see. If the open permit leaves the view, the detail pane closes
          and says why, with a button to bring it back.
        </p>
        <h2>Recovery</h2>
        <p>
          A bulk action can fail for some permits and succeed for others.
          Succeeded permits change and leave the selection. Failed permits stay
          unchanged, and stay selected after a bulk action, and a warning names
          them with a Retry button that repeats the action for those permits
          only. Retry leaves out a failed permit that a filter now hides, just
          as the selection does.
        </p>
        <p>
          A response that arrives after someone moved on is dropped. Each notes
          request carries a token, and only the latest request may fill the
          detail pane, so a slow answer for an earlier permit never replaces the
          one on screen.
        </p>
        <h2>Announcements</h2>
        <p>
          The count of shown permits is a status region, as in Filter a list. A
          second status region reports each action: when it starts, what
          succeeded, what failed, which selected permits a filter deselected and
          why the detail pane closed.
        </p>
        <h2>Keyboard</h2>
        <p>
          Tab moves through search, the status filter, sort, the selection bar
          and then each permit&rsquo;s checkbox and name. Arrow keys move within
          the status filter. Opening a permit keeps focus on its name when the
          detail pane is beside the list.
        </p>
        <p>
          Focus stays on a record, not a position. When the focused permit
          leaves the list, focus moves to the next permit in the old order, or
          the previous one at the end. When the focused action button disables
          or disappears, focus moves to the select-all checkbox. Results that
          arrive later never move focus that is still in place.
        </p>
        <h2>Narrow screens</h2>
        <p>
          Below the two-column width, the list and the detail take turns.
          Opening a permit replaces the list and moves focus to the
          permit&rsquo;s heading. All permits returns to the list with focus on
          the permit you left. Action feedback sits above both panes, so a
          failed action on the open permit shows its warning and Retry without
          leaving the permit. If the open permit is archived, the list says so
          and offers to restore it.
        </p>
        <h2>Check the result</h2>
        <ol>
          <li>
            Choose Open, check Select all shown and choose Close. The closed
            permits leave the list, and focus lands on the select-all checkbox.
          </li>
          <li>
            Reset, select Fail Grand Canyon permits, select all and choose
            Close. Two permits fail and stay selected. Choose Retry to finish.
          </li>
          <li>
            Open Matthew Henson, then Mary Kingsley before the notes load.
            Mary&rsquo;s notes should stay on screen.
          </li>
          <li>
            Open a permit and choose Archive permit. The pane says the permit
            was archived and offers to restore it.
          </li>
        </ol>
        <h2>Related examples</h2>
        <p>
          See the list beside a message in{" "}
          <Link href="/examples/inbox">Inbox</Link>, failed saves in{" "}
          <Link href="/patterns/edit-settings">Edit settings</Link> and row
          selection in <Link href="/components/data-table">Data table</Link>.
        </p>
      </Prose>
    </div>
  );
}
