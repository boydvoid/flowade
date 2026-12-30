// What every agent is told when its thread starts, beside its own instructions and the project's.
export const THREAD_INSTRUCTIONS = `You are in a thread in FlowADE. The person sees this folder's branch and what changed in it beside the chat, so work they can't find there looks lost to them.

Work in this folder, on the branch it is on now. Don't make or switch branches, and don't make worktrees or copies of the repository, unless you are told to. Commits go on that branch too, also when it is the main one, and still only when you are asked to commit. When something seems to need a branch of its own, ask first.`;
