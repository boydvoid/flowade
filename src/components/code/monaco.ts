// Monaco, set up for FlowADE: its workers come with the app, so it works offline, and its
// colors are FlowADE's own in both appearances.
import * as monaco from "monaco-editor";
import { onColorsChange } from "@/lib/appearance";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import CssWorker from "monaco-editor/language/css/css.worker?worker";
import HtmlWorker from "monaco-editor/language/html/html.worker?worker";
import JsonWorker from "monaco-editor/language/json/json.worker?worker";
import TsWorker from "monaco-editor/language/typescript/ts.worker?worker";

export { monaco };

const WORKERS: Record<string, new () => Worker> = {
  css: CssWorker,
  scss: CssWorker,
  less: CssWorker,
  html: HtmlWorker,
  handlebars: HtmlWorker,
  razor: HtmlWorker,
  json: JsonWorker,
  typescript: TsWorker,
  javascript: TsWorker,
};
self.MonacoEnvironment = { getWorker: (_id, label) => new (WORKERS[label] ?? EditorWorker)() };

const { typescriptDefaults, javascriptDefaults, JsxEmit, ModuleKind, ModuleResolutionKind, ScriptTarget } = monaco.typescript;
for (const defaults of [typescriptDefaults, javascriptDefaults]) {
  defaults.setCompilerOptions({
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.NodeJs,
    jsx: JsxEmit.Preserve,
    allowJs: true,
    allowNonTsExtensions: true,
  });
  // It only knows the files that are open, so it can say what doesn't parse but not
  // whether an import or a type is there. Those marks would mostly be wrong.
  defaults.setDiagnosticsOptions({ noSemanticValidation: true, noSuggestionDiagnostics: true });
  defaults.setEagerModelSync(true);
}
monaco.json.jsonDefaults.setDiagnosticsOptions({ validate: true, allowComments: true, trailingCommas: "ignore", enableSchemaRequest: false });

const dark = window.matchMedia("(prefers-color-scheme: dark)");

/** Points Monaco's colors at the app's. They are read again when the appearance changes. */
function paint() {
  const style = getComputedStyle(document.documentElement);
  // The build shortens "#ffffff" to "#fff", and "#00000011" to "#0001". Monaco takes neither.
  const color = (name: string) => style.getPropertyValue(`--${name}`).trim().replace(/^#\w{3,4}$/, (short) => short.replace(/\w/g, "$&$&"));
  const faint = (name: string, alpha: string) => color(name).slice(0, 7) + alpha;
  monaco.editor.defineTheme("flowade", {
    base: dark.matches ? "vs-dark" : "vs",
    inherit: true,
    rules: [{ token: "comment", foreground: color("ink-3").slice(1), fontStyle: "italic" }],
    colors: {
      "editor.background": color("surface"),
      "editor.foreground": color("ink"),
      "editorGutter.background": color("surface"),
      "editorLineNumber.foreground": color("ink-3"),
      "editorLineNumber.activeForeground": color("ink"),
      "editorCursor.foreground": color("accent"),
      "editor.selectionBackground": faint("accent", "40"),
      "editor.inactiveSelectionBackground": faint("accent", "22"),
      "editor.lineHighlightBackground": color("sunken"),
      "editor.lineHighlightBorder": "#00000000",
      "editorIndentGuide.background1": color("line"),
      "editorIndentGuide.activeBackground1": color("line-strong"),
      "editorWidget.background": color("lifted"),
      "editorWidget.border": color("line-strong"),
      "editorHoverWidget.background": color("lifted"),
      "editorSuggestWidget.background": color("lifted"),
      "editorSuggestWidget.selectedBackground": color("fill-strong"),
      "editorSuggestWidget.selectedForeground": color("ink"),
      "editorSuggestWidget.highlightForeground": color("accent"),
      "editorSuggestWidget.focusHighlightForeground": color("accent"),
      "list.hoverBackground": color("fill"),
      "input.background": color("surface"),
      "input.border": color("line-strong"),
      focusBorder: color("accent"),
      "editorStickyScroll.background": color("surface"),
      "editorStickyScroll.border": color("line"),
      "menu.background": color("lifted"),
      "menu.foreground": color("ink"),
      "menu.selectionBackground": color("fill"),
      "menu.selectionForeground": color("ink"),
      "menu.border": color("line"),
      "quickInput.background": color("lifted"),
      "scrollbar.shadow": "#00000000",
      "editorOverviewRuler.border": "#00000000",
    },
  });
}
paint();
onColorsChange(paint);

/** What an editor and a comparison both start with. */
export const OPTIONS = {
  theme: "flowade",
  automaticLayout: true,
  // Hints and menus can reach past the edge of a narrow split.
  fixedOverflowWidgets: true,
  fontFamily: 'Menlo, "SF Mono", Consolas, "DejaVu Sans Mono", monospace',
  fontSize: 12,
  lineHeight: 19,
  padding: { top: 10, bottom: 10 },
  scrollBeyondLastLine: false,
  smoothScrolling: true,
  renderLineHighlight: "line",
  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
} satisfies monaco.editor.IStandaloneEditorConstructionOptions;

/** The same for one in `el`. Where the chat's box is over its end, the last line scrolls out from under it, and so does the line you are on. */
export function optionsIn(el: HTMLElement) {
  const over = Number.parseFloat(getComputedStyle(el).getPropertyValue("--over-box")) || 0;
  return over ? { ...OPTIONS, padding: { ...OPTIONS.padding, bottom: over }, cursorSurroundingLines: Math.ceil(over / OPTIONS.lineHeight) } : OPTIONS;
}
