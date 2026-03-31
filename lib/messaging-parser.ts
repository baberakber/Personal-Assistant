/**
 * Simple text parser for messaging ingest.
 * Business commands:
 *   expense <amount> [category] [description]
 *   investment <amount> [type] [description]
 *   income <amount> [source] [description]
 *   fixed <amount> <description> [weekly|monthly|yearly]
 *   business: "Name" <command>  (prefix to target a business)
 *
 * Personal commands (no amount needed):
 *   note <text>                → creates a quick note
 *   task <title> [by <date>]  → creates a task
 *   done <task title>         → marks a task done by title substring
 *   habit <name>              → logs a habit as done today
 *   goal save <amount> <title> → adds savings to a goal
 */

export type ParsedCommand =
  | { type: "expense"; amount: number; category?: string; description?: string }
  | { type: "investment"; amount: number; investmentType?: string; description?: string }
  | { type: "income"; amount: number; source?: string; description?: string }
  | { type: "fixed"; amount: number; description: string; frequency: "weekly" | "monthly" | "yearly" }
  | { type: "note"; text: string }
  | { type: "task"; title: string; dueDate?: string }
  | { type: "done"; titleFragment: string }
  | { type: "habit"; name: string }
  | { type: "goal_save"; amount: number; title: string };

export type ParsedMessage = {
  businessName?: string;
  command: ParsedCommand;
  raw: string;
};

const NUMBER = /^\d+(\.\d+)?/;

function takeNumber(s: string): { num: number; rest: string } | null {
  const m = s.trim().match(NUMBER);
  if (!m) return null;
  return { num: parseFloat(m[0]), rest: s.trim().slice(m[0].length).trim() };
}

function takeQuoted(s: string): { value: string; rest: string } | null {
  const trimmed = s.trim();
  if (trimmed.startsWith('"')) {
    const end = trimmed.indexOf('"', 1);
    if (end === -1) return null;
    return { value: trimmed.slice(1, end), rest: trimmed.slice(end + 1).trim() };
  }
  if (trimmed.startsWith("'")) {
    const end = trimmed.indexOf("'", 1);
    if (end === -1) return null;
    return { value: trimmed.slice(1, end), rest: trimmed.slice(end + 1).trim() };
  }
  return null;
}

export function parseMessage(raw: string): ParsedMessage | null {
  const line = raw.trim();
  if (!line.length) return null;

  let rest = line;
  let businessName: string | undefined;

  // Optional: business: "Name" ...
  const bizMatch = rest.match(/^business\s*:\s*/i);
  if (bizMatch) {
    rest = rest.slice(bizMatch[0].length).trim();
    const quoted = takeQuoted(rest);
    if (quoted) { businessName = quoted.value; rest = quoted.rest; }
  }

  const parts = rest.split(/\s+/);
  if (parts.length < 1) return null;
  const cmd = parts[0].toLowerCase();

  // ---- Personal commands (no amount needed) ----

  // note <text>
  if (cmd === "note") {
    const text = rest.slice(parts[0].length).trim();
    if (!text) return null;
    return { businessName, command: { type: "note", text }, raw: line };
  }

  // task <title> [by <date>]
  if (cmd === "task") {
    const titleFull = rest.slice(parts[0].length).trim();
    if (!titleFull) return null;
    const byMatch = titleFull.match(/\s+by\s+(\S+)$/i);
    let title = titleFull;
    let dueDate: string | undefined;
    if (byMatch) {
      title = titleFull.slice(0, byMatch.index).trim();
      const parsed = new Date(byMatch[1]);
      if (!isNaN(parsed.getTime())) dueDate = parsed.toISOString().slice(0, 10);
    }
    return { businessName, command: { type: "task", title, dueDate }, raw: line };
  }

  // done <title fragment>
  if (cmd === "done") {
    const titleFragment = rest.slice(parts[0].length).trim();
    if (!titleFragment) return null;
    return { businessName, command: { type: "done", titleFragment }, raw: line };
  }

  // habit <name>
  if (cmd === "habit") {
    const name = rest.slice(parts[0].length).trim();
    if (!name) return null;
    return { businessName, command: { type: "habit", name }, raw: line };
  }

  // goal save <amount> <title>
  if (cmd === "goal" && parts[1]?.toLowerCase() === "save") {
    const afterSave = rest.slice(parts[0].length + parts[1].length).trim();
    const numResult = takeNumber(afterSave);
    if (!numResult) return null;
    const title = numResult.rest.trim();
    if (!title) return null;
    return { businessName, command: { type: "goal_save", amount: numResult.num, title }, raw: line };
  }

  // ---- Business commands (need amount) ----
  if (parts.length < 2) return null;

  const numResult = takeNumber(rest.slice(parts[0].length));
  if (!numResult) return null;
  const { num: amount, rest: afterAmount } = numResult;
  const desc = afterAmount ? afterAmount.trim() : undefined;

  if (cmd === "expense") {
    const [category, ...descParts] = desc ? desc.split(/\s+/) : [];
    return { businessName, command: { type: "expense", amount, category: category || undefined, description: descParts.length ? descParts.join(" ") : desc }, raw: line };
  }

  if (cmd === "investment" || cmd === "invest") {
    const [type, ...descParts] = desc ? desc.split(/\s+/) : [];
    return { businessName, command: { type: "investment", amount, investmentType: type || undefined, description: descParts.length ? descParts.join(" ") : desc }, raw: line };
  }

  if (cmd === "income" || cmd === "revenue") {
    const [source, ...descParts] = desc ? desc.split(/\s+/) : [];
    return { businessName, command: { type: "income", amount, source: source || undefined, description: descParts.length ? descParts.join(" ") : desc }, raw: line };
  }

  if (cmd === "fixed" || cmd === "fixedcost") {
    const freq = desc && /weekly|monthly|yearly/i.test(desc)
      ? (desc.match(/weekly|monthly|yearly/i)![0].toLowerCase() as "weekly" | "monthly" | "yearly")
      : "monthly";
    const description = desc ? desc.replace(/\s*(weekly|monthly|yearly)\s*/gi, " ").trim() || "Fixed cost" : "Fixed cost";
    return { businessName, command: { type: "fixed", amount, description, frequency: freq }, raw: line };
  }

  return null;
}
