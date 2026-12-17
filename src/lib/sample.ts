import type { Item, ItemType, Message, Priority, Source } from "./types";

export const ME = "Priya Nair";
export const ME_ROLE = "Engineering Manager · Checkout team";
export const ME_EMAIL = "priya.nair@example.com";
export const TEAM = [
  ME,
  "Aisha Khan",
  "Ben Carter",
  "Chen Wei",
  "Diego Alvarez",
  "Elena Rossi",
  "Farid Haddad",
  "Grace Okafor",
  "Hiro Tanaka",
];
export const SOURCES: Source[] = ["Slack", "Jira", "GitHub", "Email"];

/** [source, author, dayOffset, "HH:MM", text] */
type M = [Source, string, number, string, string];

function sampleUrl(id: string, n: number, source: Source, text: string): string {
  const ref = `${id}-${n}`;
  if (source === "Slack") return `https://slack.example.com/archives/CHECKOUT/${ref}`;
  if (source === "Jira") return `https://jira.example.com/browse/${id.toUpperCase()}`;
  if (source === "GitHub") {
    const num = text.match(/#(\d+)/)?.[1] ?? id.replace(/\D/g, "");
    return `https://github.example.com/checkout/pull/${num}`;
  }
  return `https://mail.example.com/thread/${ref}`;
}

function it(
  id: string,
  type: ItemType,
  title: string,
  owner: string,
  priority: Priority,
  dueOffset: number | null,
  o: {
    hours?: number;
    waiting?: string;
    customer?: boolean;
    /** Override when the listed sources differ from the message sources (as in the approved design). */
    sources?: Source[];
    summary: string;
    why: string;
    next: string;
    msgs: M[];
  },
): Item {
  const messages: Message[] = o.msgs.map(([source, author, dayOffset, time, text], n) => ({
    id: `m${n + 1}`,
    source,
    author,
    dayOffset,
    time,
    text,
    url: sampleUrl(id, n + 1, source, text),
  }));
  const sources = o.sources ?? Array.from(new Set(messages.map((m) => m.source)));
  return {
    id,
    type,
    title,
    owner,
    priority,
    dueOffset,
    hoursBlocked: o.hours ?? 0,
    waitingOn: o.waiting ?? "",
    customerImpact: !!o.customer,
    sources,
    summary: o.summary,
    why: o.why,
    next: o.next,
    messages,
  };
}

export const SAMPLE_ITEMS: Item[] = [
  it("inc-77", "Incident", "Checkout payments failing for 4% of customers", "Diego Alvarez", "P1", 0, {
    customer: true,
    summary: "Payment API errors rose from 0.3% to 4.2% after the 07:50 deploy. Diego is preparing a rollback.",
    why: "Customers cannot complete purchases while this stays open.",
    next: "Confirm the rollback time with Diego and name someone to update support.",
    msgs: [
      ["Slack", "Monitoring bot", 0, "07:58", "#incidents: error rate on /payments above 2%"],
      ["Slack", "Diego Alvarez", 0, "08:12", "Looks tied to the retry change. Preparing rollback."],
      ["GitHub", "Diego Alvarez", 0, "08:20", "Opened revert pull request #495"],
    ],
  }),
  it("chk-482", "Blocker", "Refund flow waiting on security review", "Ben Carter", "P1", 1, {
    hours: 48,
    waiting: "Security team review",
    sources: ["GitHub", "Jira"],
    summary: "Pull request #482 is complete and tests pass, but it has had no security reviewer for two days.",
    why: "The refund release is due tomorrow and cannot merge without this review.",
    next: "Ask the security lead to assign a reviewer today.",
    msgs: [
      ["GitHub", "Ben Carter", -2, "10:05", "Requested review from the security team on #482"],
      ["Jira", "Ben Carter", -1, "16:40", "CHK-482 moved to Blocked"],
      ["Slack", "Ben Carter", -1, "16:42", "Still no reviewer on the refund PR"],
    ],
  }),
  it("esc-19", "Request", "Northwind Retail reports duplicate charges", "Grace Okafor", "P1", 0, {
    customer: true,
    summary: "The customer reports 12 orders charged twice and asks for an explanation by end of day.",
    why: "A named customer is waiting and has set a deadline.",
    next: "Reply with an acknowledgement now and share findings by 5pm.",
    msgs: [
      ["Email", "Northwind Retail", 0, "07:35", "We see 12 duplicate charges since yesterday. Please explain by end of day."],
      ["Email", "Grace Okafor", 0, "08:05", "Looking into it."],
    ],
  }),
  it("dec-31", "Decision", "Cut saved cards or move the January release", "Priya Nair", "P1", 0, {
    summary: "Product needs a call: drop saved cards from the January release, or move the date by one week.",
    why: "Sprint planning tomorrow depends on your answer.",
    next: "Reply to product with your choice and the reason.",
    msgs: [
      ["Email", "Product lead", -1, "17:10", "We need a decision before planning on Friday."],
      ["Jira", "Aisha Khan", -1, "18:00", "Saved cards estimate raised from 5 to 13 points"],
    ],
  }),
  it("pay-88", "Blocker", "Sandbox credentials missing for new payment provider", "Elena Rossi", "P2", 2, {
    hours: 72,
    waiting: "Vendor support",
    summary: "Elena asked the vendor for sandbox keys on Monday and followed up once. No reply yet.",
    why: "Integration work has been idle for three days.",
    next: "Escalate through the vendor account manager.",
    msgs: [
      ["Email", "Elena Rossi", -3, "09:30", "Requested sandbox access"],
      ["Email", "Elena Rossi", -1, "09:15", "Following up on the request"],
    ],
  }),
  it("db-12", "Blocker", "Order table migration needs DBA approval", "Chen Wei", "P2", 1, {
    hours: 20,
    waiting: "Database admin approval",
    summary: "The migration script is ready. It needs approval before the Friday maintenance window.",
    why: "Missing the window pushes the change out a week.",
    next: "Ping the DBA on call and share the rollback plan.",
    msgs: [
      ["Jira", "Chen Wei", -1, "14:00", "DB-12 flagged as blocked"],
      ["Slack", "Chen Wei", -1, "14:05", "Waiting on DBA sign-off"],
    ],
  }),
  it("pr-491", "Review", "Retry logic pull request waiting for review", "Hiro Tanaka", "P2", 0, {
    summary: "Pull request #491 has 210 changed lines and one approval of two.",
    why: "It is part of the payments reliability goal for this sprint.",
    next: "Ask a second reviewer to pick it up before lunch.",
    msgs: [
      ["GitHub", "Hiro Tanaka", -1, "11:20", "Opened #491"],
      ["GitHub", "Aisha Khan", -1, "15:45", "Approved"],
    ],
  }),
  it("ux-54", "Review", "Receipt page design needs sign-off", "Aisha Khan", "P3", 2, {
    summary: "Design shared two receipt layouts and asked which one to build.",
    why: "Front-end work starts Monday.",
    next: "Pick a layout in the design thread.",
    msgs: [["Slack", "Design", -2, "13:00", "Two options for the receipt page, feedback welcome"]],
  }),
  it("rel-214", "Update", "Version 2.14 deployed to production", "Farid Haddad", "P3", null, {
    summary: "The release pipeline finished. This deploy came just before the payment errors began.",
    why: "Useful context for the open payment incident.",
    next: "No action needed.",
    msgs: [["GitHub", "Release pipeline", 0, "07:50", "Deployed v2.14"]],
  }),
  it("chk-231", "Update", "Guest checkout finished and closed", "Aisha Khan", "P3", null, {
    summary: "CHK-231 passed testing and moved to Done.",
    why: "Sprint goal item complete.",
    next: "Consider a thank-you note.",
    msgs: [["Jira", "Aisha Khan", 0, "08:30", "CHK-231 moved to Done"]],
  }),
  it("pr-488", "Update", "Flaky order tests fixed and merged", "Hiro Tanaka", "P3", null, {
    summary: "Pull request #488 removes the timing issue behind random build failures.",
    why: "Builds should fail less often.",
    next: "No action needed.",
    msgs: [["GitHub", "Hiro Tanaka", 0, "08:48", "Merged #488"]],
  }),
  it("hr-6", "Update", "Grace shared the on-call rota for the holidays", "Grace Okafor", "P3", null, {
    summary: "Holiday on-call cover is posted. All days have a name.",
    why: "No coverage gaps to fix.",
    next: "No action needed.",
    msgs: [["Slack", "Grace Okafor", 0, "09:02", "Holiday rota is up"]],
  }),
];
