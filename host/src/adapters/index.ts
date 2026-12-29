import { claude } from "./claude";
import { codex } from "./codex";
import type { Adapter } from "./types";

/** The adapters threads can run on, keyed by `Provider.adapter`. ACP comes later. */
export const adapters: { claude: Adapter; codex: Adapter } = { claude, codex };
