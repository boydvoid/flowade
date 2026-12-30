// Git's fetch as an icon (`fetch` in design/components/Icon.html): an arrow that comes down in pieces, as in VS Code.
// Lucide has none, so it is drawn on Lucide's grid with its lines, and is used like the others.
import { createLucideIcon } from "lucide-react";

export const FetchIcon = createLucideIcon("Fetch", ["M12 3v3.5", "M12 10v3.5", "M12 17v4", "m5 14 7 7 7-7"].map((d) => ["path", { d, key: d }]));
