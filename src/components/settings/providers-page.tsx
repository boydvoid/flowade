import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { listen, openUrl } from "@/lib/native";
import { AlertTriangle, RefreshCw } from "lucide-react";
import type { Provider } from "@shared/protocol";
import { useProviders, useRescan } from "@/lib/providers";
import { Badge, Button, ProviderMark, type BadgeTone } from "@/components/ui";
// The terminal is only loaded when a sign-in opens.
const SignInSheet = lazy(() => import("./sign-in-sheet").then((m) => ({ default: m.SignInSheet })));

const badges: Record<Provider["state"], { tone: BadgeTone; label: string }> = {
  connected: { tone: "ok", label: "Connected" },
  unknown: { tone: "neutral", label: "Installed" },
  signedOut: { tone: "bad", label: "Signed out" },
  updateNeeded: { tone: "warn", label: "Update needed" },
  unsupported: { tone: "neutral", label: "Not supported yet" },
  notInstalled: { tone: "neutral", label: "Not installed" },
};

/** Connect: every agent CLI found on this machine, with the state it is in. */
export function ProvidersPage() {
  const providers = useProviders();
  const rescan = useRescan();
  const [signingIn, setSigningIn] = useState<Provider | null>(null);
  const [hostDown, setHostDown] = useState<string | null>(null);

  useEffect(() => {
    return listen<string>("host:down", setHostDown);
  }, []);

  const scanning = providers.isFetching || rescan.isPending;
  const error = hostDown ?? (providers.error ? String(providers.error) : null);

  return (
    <>
      <div className="flex flex-col gap-1.5 pb-2">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em]">Providers</h1>
        <p className="m-0 leading-[1.5] text-ink-2">
          FlowADE drives the agent CLIs you already have, signed in to your own subscriptions. It
          never handles your credentials.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-card bg-bad-soft px-3.5 py-2.5 text-bad">
          <AlertTriangle size={15} strokeWidth={1.75} />
          <span className="flex-1">{error}</span>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <span className="flex-1 text-[12px] text-ink-3">
          {scanning
            ? "Looking for agent CLIs…"
            : providers.data
              ? `Checked ${new Date(providers.data.scannedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
              : ""}
        </span>
        <Button
          variant="ghost"
          icon={RefreshCw}
          disabled={scanning}
          onClick={() => rescan.mutate()}
        >
          Rescan
        </Button>
      </div>

      <div className="flex flex-col overflow-hidden rounded-card border border-line bg-lifted">
        {providers.data
          ? providers.data.providers.map((provider) => (
              <ProviderRow
                key={provider.id}
                provider={provider}
                onSignIn={() => setSigningIn(provider)}
              />
            ))
          : [0, 1, 2].map((i) => <SkeletonRow key={i} />)}
      </div>

      {signingIn && (
        <Suspense fallback={null}>
          <SignInSheet
            provider={signingIn}
            onClose={() => {
              setSigningIn(null);
              rescan.mutate();
            }}
          />
        </Suspense>
      )}
    </>
  );
}

function ProviderRow({ provider, onSignIn }: { provider: Provider; onSignIn: () => void }) {
  const badge = badges[provider.state];
  return (
    <div className="flex h-14 items-center gap-3 border-b border-line px-3.5 last:border-b-0">
      <ProviderMark letters={provider.mark} />
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="font-medium">{provider.name}</span>
        <span className="truncate text-[12px] text-ink-2">{provider.detail}</span>
      </div>
      <Badge tone={badge.tone}>{badge.label}</Badge>
      <RowAction provider={provider} onSignIn={onSignIn} />
    </div>
  );
}

function RowAction({ provider, onSignIn }: { provider: Provider; onSignIn: () => void }) {
  const open = () => provider.helpUrl && void openUrl(provider.helpUrl);
  switch (provider.state) {
    case "signedOut":
      return provider.canSignIn ? (
        <Button variant="primary" onClick={onSignIn}>
          Sign in
        </Button>
      ) : null;
    case "unknown":
      return provider.canSignIn ? <Button onClick={onSignIn}>Sign in</Button> : null;
    case "updateNeeded":
      return provider.helpUrl ? <Button onClick={open}>Update</Button> : null;
    case "notInstalled":
      return provider.helpUrl ? <Button onClick={open}>Install</Button> : null;
    case "connected":
      return <ManageMenu provider={provider} onSignIn={onSignIn} />;
    case "unsupported":
      return null;
  }
}

function ManageMenu({ provider, onSignIn }: { provider: Provider; onSignIn: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  const items = [
    provider.canSignIn && { label: "Sign in again", run: onSignIn },
    provider.helpUrl && { label: "Open its website", run: () => void openUrl(provider.helpUrl!) },
  ].filter(Boolean) as { label: string; run: () => void }[];
  if (items.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <Button onClick={() => setOpen((v) => !v)}>Manage</Button>
      {open && (
        <div className="absolute right-0 top-8 z-10 flex w-48 flex-col gap-px rounded-card border border-line bg-lifted p-1 shadow-sheet">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setOpen(false);
                item.run();
              }}
              className="flex h-7 items-center rounded-xs px-2 text-left hover:bg-fill"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex h-14 items-center gap-3 border-b border-line px-3.5 last:border-b-0">
      <span className="size-7 rounded-[7px] bg-fill" />
      <div className="flex flex-1 flex-col gap-1.5">
        <span className="h-2.5 w-28 rounded-xs bg-fill" />
        <span className="h-2 w-48 rounded-xs bg-fill" />
      </div>
    </div>
  );
}
