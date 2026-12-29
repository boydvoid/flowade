// Claude Code checks some commands whatever the rules allow, such as an `rm` that could take
// the whole project with it. This says why in the person's words, from its own reasons.
// Full access never asks, so it doesn't get here.

const REMOVALS: [RegExp, string][] = [
  [/on (?:working|workspace) directory|directory or its ancestor/i, "This deletes the folder the thread works in, or one that contains it."],
  [/critical|drive root|mounted drive/i, "This deletes a system folder or a whole drive."],
  [/directory changes/i, "This changes folder and then deletes, so what it would delete can't be told beforehand."],
  [/possibly-empty/i, "This deletes a path that starts with a variable. If the variable is empty, it could delete far more than intended."],
  [/unresolvable|known only when it runs|can't tell what|cannot be statically/i, "What this deletes isn't known until it runs."],
];

/** Why Claude Code stopped at a safety check, or null when it was something else that asked. */
export function safetyReason(reason: string | undefined, type: string | undefined): string | null {
  if (!reason) return null;
  // In a command made of several, the check on one of them comes as the whole command's result.
  if (type !== "safetyCheck" && !(type === "subcommandResults" && reason.startsWith("Dangerous rm"))) return null;
  if (!/\brm(?:dir)?\b|remov/i.test(reason)) return reason;
  const known = REMOVALS.find(([pattern]) => pattern.test(reason));
  // Its own words, when they are new.
  return known ? `${known[1]} Files deleted this way don't go to the Trash.` : reason;
}
