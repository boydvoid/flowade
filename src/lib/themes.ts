// Artifact themes in the UI: the list, the default, and saving the person's own.
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { ThemesChangedMessage, type Params, type Themes } from "@shared/protocol";
import type { ArtifactTheme } from "@shared/themes";
import { hostCall } from "./host";

export const themesKey = ["artifactThemes"] as const;

export function useThemes() {
  return useQuery({ queryKey: themesKey, queryFn: () => hostCall("themes.list", {}), staleTime: Infinity });
}

/** The theme an artifact shows in: its own, or the default. */
export function themeOf(themes: Themes | undefined, id: string | null): ArtifactTheme | undefined {
  return themes?.themes.find((t) => t.id === id) ?? themes?.themes.find((t) => t.id === themes.defaultId);
}

export function useSaveTheme() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (theme: ArtifactTheme) => hostCall("themes.save", theme),
    onSuccess: (themes) => client.setQueryData(themesKey, themes),
  });
}

export function useDeleteTheme() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("themes.delete", { id }),
    onSuccess: (themes) => {
      client.setQueryData(themesKey, themes);
      // Artifacts that used it are back on the default.
      void client.invalidateQueries({ queryKey: ["artifacts"] });
      void client.invalidateQueries({ queryKey: ["artifact"] });
    },
  });
}

export function useSetDefaultTheme() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("themes.setDefault", { id }),
    onSuccess: (themes) => client.setQueryData(themesKey, themes),
  });
}

export function useSetArtifactTheme() {
  return useMutation({ mutationFn: (p: Params<"artifacts.setTheme">) => hostCall("artifacts.setTheme", p) });
}

/** Applies a host event about themes. True when it was one. */
export function handleThemeEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "themes.changed") return false;
  const parsed = ThemesChangedMessage.safeParse(params);
  if (parsed.success) client.setQueryData(themesKey, parsed.data);
  return true;
}
