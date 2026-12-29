// Threads and projects in the UI: TanStack Query over the host, kept live by the
// host's `thread.event` notifications, which patch the cache in place.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "@/components/overlays";
import { listen } from "./native";
import {
  InboxItem,
  ThreadEventMessage,
  type Attachment,
  type FoundSession,
  type Item,
  type Params,
  type Project,
  type Thread,
} from "@shared/protocol";
import { followWork, setWork, useAtWork, workFrom } from "./at-work";
import { hostCall } from "./host";
import { handleFilesEvent } from "./files";
import { startHop } from "./finish-hop";
import { handleFolderEvent } from "./folders";
import { handleNoteEvent } from "./notes";
import { handleThemeEvent } from "./themes";

export const threadsKey = ["threads"] as const;
export const threadKey = (id: string) => ["thread", id] as const;
export const projectsKey = ["projects"] as const;

type ThreadData = { thread: Thread; items: Item[] };

export function useProjects() {
  return useQuery({ queryKey: projectsKey, queryFn: async () => (await hostCall("projects.list", {})).projects });
}

export function useThreads() {
  return useQuery({ queryKey: threadsKey, queryFn: async () => (await hostCall("threads.list", {})).threads });
}

export function useThread(id: string | null) {
  return useQuery({
    queryKey: threadKey(id ?? ""),
    queryFn: () => hostCall("threads.get", { id: id! }),
    enabled: Boolean(id),
    // Events keep it current; a refetch would only race them.
    staleTime: Infinity,
  });
}

export function useModels(providerId: string | null) {
  return useQuery({
    queryKey: ["models", providerId],
    queryFn: async () => (await hostCall("models.list", { providerId: providerId! })).models,
    enabled: Boolean(providerId),
    staleTime: 10 * 60_000,
  });
}

export function useBranches(path: string | null) {
  return useQuery({
    queryKey: ["branches", path],
    queryFn: () => hostCall("git.branches", { path: path! }),
    enabled: Boolean(path),
    staleTime: 30_000,
  });
}

export function useOpenFolder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (path: string) => hostCall("projects.open", { path }),
    onSuccess: (project) =>
      client.setQueryData<Project[]>(projectsKey, (list = []) =>
        list.some((p) => p.id === project.id) ? list : [...list, project],
      ),
  });
}

/** Adds a project from a repository somewhere else, or an empty one. */
export function useMakeProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ from, into }: { from: { url: string } | { name: string }; into: string }) =>
      "url" in from ? hostCall("projects.clone", { url: from.url, into }) : hostCall("projects.start", { name: from.name, into }),
    onSuccess: (project) => client.setQueryData<Project[]>(projectsKey, (list = []) => [...list.filter((p) => p.id !== project.id), project]),
  });
}

export function useCreateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"projects.create">) => hostCall("projects.create", p),
    onSuccess: (project) => client.setQueryData<Project[]>(projectsKey, (list = []) => [...list, project]),
  });
}

export function useUpdateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"projects.update">) => hostCall("projects.update", p),
    onSuccess: (project) =>
      client.setQueryData<Project[]>(projectsKey, (list = []) => list.map((p) => (p.id === project.id ? project : p))),
  });
}

/** Tells the host the person is looking at this thread now, so the Inbox stops counting it. */
export function useMarkSeen(thread: Thread | undefined) {
  const updatedAt = thread?.updatedAt;
  const id = thread?.id;
  useEffect(() => {
    if (!id) return;
    void hostCall("threads.seen", { id }).catch(() => {});
  }, [id, updatedAt]);
}

/** Everything a deletion can change: lists, the Inbox, and what Import offers again. */
function refreshAfterDelete(client: QueryClient) {
  for (const queryKey of [threadsKey, projectsKey, inboxKey, importKey]) void client.invalidateQueries({ queryKey });
}

export function useDeleteThread() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("threads.delete", { id }),
    onSuccess: (_, id) => {
      client.setQueryData<Thread[]>(threadsKey, (list) => list?.filter((t) => t.id !== id));
      client.removeQueries({ queryKey: threadKey(id) });
      refreshAfterDelete(client);
    },
  });
}

export function useDeleteProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("projects.delete", { id }),
    onSuccess: (_, id) => {
      client.setQueryData<Project[]>(projectsKey, (list) => list?.filter((p) => p.id !== id));
      client.setQueryData<Thread[]>(threadsKey, (list) => list?.filter((t) => t.projectId !== id));
      refreshAfterDelete(client);
    },
  });
}

export const importKey = ["import"] as const;

/** Sessions on this device that can become threads. Reading them takes a few seconds. */
export function useImportScan(enabled = true) {
  return useQuery({
    queryKey: importKey,
    queryFn: () => hostCall("import.scan", {}),
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useRunImport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ sessions, into }: { sessions: FoundSession[]; into?: Record<string, string> }) =>
      hostCall("import.run", { sessions, into }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: threadsKey });
      void client.invalidateQueries({ queryKey: importKey });
    },
  });
}

export const inboxKey = ["inbox"] as const;

export function useInbox() {
  return useQuery({ queryKey: inboxKey, queryFn: async () => (await hostCall("inbox.list", {})).items });
}

/** Items waiting on an answer: an approval or a question. */
export function needsAnswer(item: InboxItem) {
  return !item.resolvedAt && (item.kind === "approval" || item.kind === "question");
}

export function useCreateThread() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (params: Params<"threads.create">) => hostCall("threads.create", params),
    onSuccess: (thread) => upsertThread(client, thread),
  });
}

/** Send, respond, stop and update share one shape: call, and let events update the cache. */
export function useThreadActions(id: string) {
  const client = useQueryClient();
  const send = useMutation({
    mutationFn: (message: string | { text: string; context?: string; images?: Attachment[]; about?: string[] }) =>
      hostCall("threads.send", typeof message === "string" ? { id, text: message } : { id, ...message }),
  });
  const respond = useMutation({
    mutationFn: (p: Omit<Params<"threads.respond">, "id">) => hostCall("threads.respond", { id, ...p }),
  });
  const answer = useMutation({
    mutationFn: (p: Omit<Params<"threads.answer">, "id">) => hostCall("threads.answer", { id, ...p }),
  });
  const stop = useMutation({ mutationFn: () => hostCall("threads.stop", { id }) });
  const update = useMutation({
    mutationFn: (p: Omit<Params<"threads.update">, "id">) => hostCall("threads.update", { id, ...p }),
    onSuccess: (thread) => upsertThread(client, thread),
  });
  return { send, respond, answer, stop, update };
}

/** Gives a thread a name of the person's own. */
export function useRenameThread() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => hostCall("threads.update", { id, title }),
    onSuccess: (thread) => upsertThread(client, thread),
  });
}

/** Names a thread after its conversation, and says so with a way back. */
export function useSuggestName() {
  const client = useQueryClient();
  const rename = useRenameThread();
  return useMutation({
    mutationFn: ({ id }: { id: string; title: string }) => hostCall("threads.suggestName", { id }),
    onMutate: () => toast("Thinking of a name…"),
    onSuccess: (thread, { id, title }) => {
      upsertThread(client, thread);
      if (thread.title === title) toast("The name it has still fits");
      else toast(`Named “${thread.title}”`, { label: "Undo", run: () => rename.mutate({ id, title }) });
    },
    onError: (failure) => toast(failure.message),
  });
}

/** Puts a thread away under Finished, or takes it back out. */
export function useFinishThread() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, finished }: { id: string; finished: boolean }) => hostCall("threads.update", { id, finished }),
    onMutate: ({ id, finished }) => finished && startHop(id),
    onSuccess: (thread) => upsertThread(client, thread),
    onError: (failure) => toast(failure.message),
  });
}

/** Whether the sidebar's Finished section is open. */
export const useFinishedOpen = create<{ open: boolean; toggle: () => void }>()(
  persist((set) => ({ open: false, toggle: () => set((s) => ({ open: !s.open })) }), { name: "flowade.finished" }),
);

/** The notice on a thread whose copied session's original kept going elsewhere. */
export function useOriginActions(id: string) {
  const client = useQueryClient();
  const dismiss = useMutation({ mutationFn: () => hostCall("threads.dismissOrigin", { id }) });
  const importOriginal = useMutation({
    mutationFn: () => hostCall("threads.importOriginal", { id }),
    onSuccess: ({ thread }) => {
      upsertThread(client, thread);
      void client.invalidateQueries({ queryKey: threadsKey });
    },
  });
  return { dismiss, importOriginal };
}

/** True when work done in the session's own app came in since the person last opened the thread. */
export function continuedUnseen(thread: Thread): boolean {
  return Boolean(thread.continuedAt && (!thread.seenAt || thread.continuedAt > thread.seenAt));
}

function upsertThread(client: QueryClient, thread: Thread) {
  client.setQueryData<Thread[]>(threadsKey, (list) => {
    if (!list) return list;
    const rest = list.filter((t) => t.id !== thread.id);
    return [thread, ...rest];
  });
  client.setQueryData<ThreadData>(threadKey(thread.id), (data) => (data ? { ...data, thread } : data));
}

/** Applies the host's thread events to the cache. Mounted once, at the root. */
export function useThreadEvents() {
  const client = useQueryClient();
  useEffect(() => {
    const unlisten = listen<{ method?: string; params?: unknown }>("host:event", (payload) => {
      if (payload.method === "inbox.changed") {
        const parsed = InboxItem.safeParse((payload.params as { item?: unknown } | undefined)?.item);
        if (parsed.success) void client.invalidateQueries({ queryKey: inboxKey });
        return;
      }
      if (handleFilesEvent(client, payload.method, payload.params)) return;
      if (handleFolderEvent(client, payload.method, payload.params)) return;
      if (handleThemeEvent(client, payload.method, payload.params)) return;
      if (handleNoteEvent(client, payload.method, payload.params)) return;
      if (payload.method !== "thread.event") return;
      const parsed = ThreadEventMessage.safeParse(payload.params);
      if (!parsed.success) return;
      const { threadId, event } = parsed.data;
      followWork(threadId, event, client.getQueryData<Thread[]>(threadsKey)?.find((t) => t.id === threadId)?.cwd);
      if (event.type === "step") return;
      if (event.type === "thread") {
        upsertThread(client, event.thread);
        // A turn that ended or a commit can change the working tree.
        void client.invalidateQueries({ queryKey: ["changes", threadId] });
        return;
      }
      client.setQueryData<ThreadData>(threadKey(threadId), (data) => {
        if (!data) return data;
        if (event.type === "delta") {
          return {
            ...data,
            items: data.items.map((item) =>
              item.id === event.id && (item.type === "text" || item.type === "thinking")
                ? { ...item, text: item.text + event.text }
                : item,
            ),
          };
        }
        const at = data.items.findIndex((item) => item.id === event.item.id);
        const items = [...data.items];
        if (at === -1) items.push(event.item);
        else items[at] = event.item;
        return { ...data, items };
      });
    });
    // What the ones that were already working when the window opened are doing.
    void client.ensureQueryData({ queryKey: threadsKey, queryFn: async () => (await hostCall("threads.list", {})).threads }).then((threads) => {
      for (const { id, status, attention } of threads) {
        if (status !== "running" && attention?.kind !== "approval" && attention?.kind !== "choice") continue;
        void hostCall("threads.get", { id })
          .then(({ thread, items }) => !useAtWork.getState().byThread[id] && setWork(id, workFrom(thread, items)))
          .catch(() => {});
      }
    }, () => {});
    // Coming back to the window is when work done in Claude Code or Codex is likely waiting.
    const catchUp = () => void hostCall("threads.catchUp", {}).catch(() => {});
    window.addEventListener("focus", catchUp);
    return () => {
      window.removeEventListener("focus", catchUp);
      unlisten();
    };
  }, [client]);
}

// ── Display helpers ──

export const PROJECT_COLORS: Record<string, string> = {
  purple: "#6550e0",
  green: "#2b9a5d",
  orange: "#c17c0e",
  blue: "#2f6fd6",
  pink: "#c8458f",
  teal: "#1f8f8a",
  grey: "#8a8a95",
};

export function projectColor(color: string | undefined) {
  return PROJECT_COLORS[color ?? "grey"] ?? PROJECT_COLORS.grey;
}

export const MODE_LABELS = {
  readOnly: { label: "Read only", hint: "Looks, changes nothing" },
  askEdits: { label: "Ask before edits", hint: "Every change waits" },
  canEdit: { label: "Can edit", hint: "Asks before commands" },
  fullAccess: { label: "Full access", hint: "Never asks, even before deletes" },
} as const;

/** "now", "12m", "2h", "3d", "3w", as in the thread list. */
export function ago(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 7 * 86_400) return `${Math.floor(seconds / 86_400)}d`;
  return `${Math.floor(seconds / (7 * 86_400))}w`;
}

/** The same inside a sentence: "opened 5m ago". */
export const longAgo = (iso: string) => ago(iso).replace(/\d+\w$/, "$& ago").replace("now", "just now");

/** Every file a thread changed, with its line counts summed. */
export function changedFiles(items: Item[]) {
  const files = new Map<string, { path: string; added: number; removed: number }>();
  for (const item of items) {
    if (item.type !== "tool" || !item.diff || item.status === "failed") continue;
    const entry = files.get(item.diff.path) ?? { path: item.diff.path, added: 0, removed: 0 };
    entry.added += item.diff.added;
    entry.removed += item.diff.removed;
    files.set(item.diff.path, entry);
  }
  return [...files.values()];
}
