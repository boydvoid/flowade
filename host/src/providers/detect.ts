import type { Provider, ProviderList } from "../../../shared/protocol";
import { loginEnv } from "../env";
import { exec } from "../exec";
import { specs, type Auth, type Ctx, type Spec } from "./specs";

/** Builds the row for one provider from what detection found. Pure, so it is easy to test. */
export function describe(
  spec: Spec,
  found: { path: string | null; version: string | null; supported: boolean; auth: Auth | null },
): Provider {
  const base = {
    id: spec.id,
    name: spec.name,
    mark: spec.mark,
    adapter: spec.adapter,
    path: found.path,
    version: found.version,
    helpUrl: spec.helpUrl,
  };
  const label = `${spec.bins[0]}${found.version ? ` ${found.version}` : ""}`;

  if (!found.path) {
    return {
      ...base,
      state: "notInstalled",
      plan: null,
      detail: "Not found on your PATH",
      canSignIn: false,
    };
  }
  if (!found.supported) {
    return spec.whenUnsupported === "update"
      ? {
          ...base,
          state: "updateNeeded",
          plan: null,
          detail: `${label} is too old to connect`,
          canSignIn: false,
        }
      : {
          ...base,
          state: "unsupported",
          plan: null,
          detail: `${label} · FlowADE can't drive it yet`,
          canSignIn: false,
        };
  }

  const canSignIn = spec.signInArgs !== null;
  const plan = found.auth?.plan ?? null;
  const signedIn = found.auth?.signedIn ?? null;
  if (signedIn === false) {
    return {
      ...base,
      state: "signedOut",
      plan: null,
      detail: `${label} · not signed in`,
      canSignIn,
    };
  }
  if (signedIn === null) {
    return {
      ...base,
      state: "unknown",
      plan: null,
      detail: `${label} · sign-in is checked when a thread starts`,
      canSignIn,
    };
  }
  return {
    ...base,
    state: "connected",
    plan,
    detail: plan ? `${plan} · ${label}` : label,
    canSignIn,
  };
}

async function detectOne(spec: Spec, ctx: Ctx): Promise<Provider> {
  const path = spec.bins.map((bin) => Bun.which(bin, { PATH: ctx.env.PATH })).find(Boolean) ?? null;
  if (!path) return describe(spec, { path: null, version: null, supported: false, auth: null });

  const versionRun = await exec(path, spec.versionArgs, { env: ctx.env });
  const version = spec.parseVersion(`${versionRun.stdout}\n${versionRun.stderr}`);
  const supported = await spec.supports(path, ctx).catch(() => false);
  // Sign-in is only read for versions that can connect.
  const auth = supported && spec.auth ? await spec.auth(path, ctx).catch(() => null) : null;
  return describe(spec, { path, version, supported, auth });
}

const ORDER: Provider["state"][] = [
  "connected",
  "unknown",
  "signedOut",
  "updateNeeded",
  "unsupported",
  "notInstalled",
];

let last: ProviderList | null = null;
let running: Promise<ProviderList> | null = null;

/** Scans every known CLI in parallel. Repeated calls share one scan, and the last result is kept until `force`. */
export async function listProviders(force = false): Promise<ProviderList> {
  if (last && !force) return last;
  if (running) return running;
  running = (async () => {
    const ctx = { env: await loginEnv() };
    const found = await Promise.all(specs.map((spec) => detectOne(spec, ctx)));
    // Most usable first; within a state, Claude and Codex before the ACP agents. The sort is stable, so the spec order breaks ties.
    const viaAcp = (p: Provider) => (p.adapter === "acp" ? 1 : 0);
    found.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || viaAcp(a) - viaAcp(b));
    last = { providers: found, scannedAt: new Date().toISOString() };
    return last;
  })().finally(() => {
    running = null;
  });
  return running;
}

export async function signInCommand(id: string) {
  const spec = specs.find((s) => s.id === id);
  if (!spec || spec.signInArgs === null) throw new Error(`${id} has no sign-in command`);
  const env = await loginEnv();
  const path = spec.bins.map((bin) => Bun.which(bin, { PATH: env.PATH })).find(Boolean);
  if (!path) throw new Error(`${spec.name} is not installed`);
  return {
    title: `Sign in to ${spec.name}`,
    command: path,
    args: spec.signInArgs,
    env: { PATH: env.PATH ?? "" },
  };
}
