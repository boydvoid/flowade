import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProviderList } from "@shared/protocol";
import { hostCall } from "./host";

export const providersKey = ["providers"] as const;

// The host scans once at start-up. After that, every refetch (window focus, a
// finished sign-in, Rescan) asks for a fresh scan, because a CLI may have been
// installed, updated or signed in from a terminal meanwhile.
let firstLoad = true;

export function useProviders() {
  return useQuery({
    queryKey: providersKey,
    queryFn: async () => {
      const force = !firstLoad;
      firstLoad = false;
      return hostCall("providers.list", { force });
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

export function useRescan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => hostCall("providers.list", { force: true }),
    onSuccess: (list) => client.setQueryData<ProviderList>(providersKey, list),
  });
}

export function hasConnectedProvider(list: ProviderList | undefined): boolean {
  return Boolean(list?.providers.some((p) => p.state === "connected" || p.state === "unknown"));
}
