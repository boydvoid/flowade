// What an artifact's frame loads before the artifact: every module it can import, and mount().
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import * as recharts from "recharts";
import * as lucide from "lucide-react";
import { createRoot } from "react-dom/client";
import * as utils from "@/lib/utils";
import * as artifact from "@/components/artifact";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sample } from "./sample";
import { ui } from "./ui";

const modules: Record<string, object> = {
  react: React,
  "react/jsx-runtime": jsxRuntime,
  recharts,
  "lucide-react": lucide,
  "@/lib/utils": utils,
  "@/components/artifact": artifact,
  ...ui,
};

const report = (error: unknown) =>
  parent.postMessage({ flowadeArtifactError: error instanceof Error ? error.message : String(error) }, "*");

class Boundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    report(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function mount(App: React.ComponentType) {
  createRoot(document.getElementById("root")!).render(
    React.createElement(Boundary, null, React.createElement(TooltipProvider, null, React.createElement(App))),
  );
}

Object.assign(globalThis, { __kit: { modules, mount, Sample } });
