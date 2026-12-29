// The UI's side of the agent host. Every reply is checked against the shared
// protocol before the UI sees it.
import { invoke } from "./native";
import { methods, type Method, type Params, type Result } from "@shared/protocol";

export async function hostCall<M extends Method>(method: M, params: Params<M>): Promise<Result<M>> {
  const raw = await invoke<unknown>("host_call", { method, params });
  return methods[method].result.parse(raw) as Result<M>;
}

/** Where a frame loads a design's page from (desktop/main.ts answers it). */
export const designUrl = (address: string) => `design://localhost${address}`;
