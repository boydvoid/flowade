// The styles a project's designs share: the tokens in design/styles.css, shown as what
// they are. Values are edited here or by an agent; the file is what counts either way.
import { useState } from "react";
import { Code, Eraser, LayoutTemplate, Plus } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { addToken, applyTemplate, readTokens, removeTokens, usesOf, type StyleToken, type TokenKind } from "@shared/design-styles";
import { STYLE_TEMPLATES } from "@shared/design-templates";
import { Menu } from "@/components/menu";
import { openFile } from "@/lib/files";
import { Button } from "@/components/ui";
import { draftChat } from "@/lib/chat-draft";
import { useLook, useStyles, useStylesEdit } from "@/lib/designs";
import { useProjectId } from "@/lib/panels";
import { AgentChips } from "./agent-chip";
import { Themes } from "./themes";
import { NameField, TokenRow } from "./tokens";

/** What a new token of each kind is called and set to before the person changes it. */
const SECTIONS: { kind: TokenKind; label: string; add: string; prefix: string; value: string }[] = [
  { kind: "color", label: "Colors", add: "color", prefix: "", value: "#808080" },
  { kind: "type", label: "Type", add: "text size", prefix: "text-", value: "16px" },
  { kind: "space", label: "Spacing", add: "space", prefix: "space-", value: "16px" },
  { kind: "corner", label: "Corners", add: "corner", prefix: "radius-", value: "8px" },
  { kind: "shadow", label: "Shadows", add: "shadow", prefix: "shadow-", value: "0 1px 3px #0000001a" },
  { kind: "other", label: "Other", add: "", prefix: "", value: "" },
];

/** What the names of a kind all start with, such as "color-" in Tailwind's. */
const startOf = (tokens: StyleToken[], otherwise: string) => {
  const start = /^[a-z]+-/.exec(tokens[0]?.name ?? "")?.[0];
  return start && tokens.length > 1 && tokens.every((t) => t.name.startsWith(start)) ? start : otherwise;
};

export function StylesPanel({ root }: { root: string }) {
  const projectId = useProjectId();
  const styles = useStyles(projectId, root);
  const editor = useStylesEdit(projectId, root);
  const { look, themes } = useLook(projectId, root);
  const theme = themes.find((t) => t.id === look.theme);
  const [adding, setAdding] = useState<TokenKind | null>(null);
  const data = styles.data;
  if (!data)
    return (
      <div className="flex min-w-0 flex-1 items-center justify-center px-6 text-center text-ink-3">
        {styles.error ? styles.error.message : null}
      </div>
    );
  const { css, uses } = data;
  const tokens = readTokens(css, look.theme);
  const unused = readTokens(css).filter((t) => !usesOf(uses, t.name));

  const start = (id: string) => {
    const template = STYLE_TEMPLATES.find((t) => t.id === id)!;
    editor.edit((now) => applyTemplate(now, template.css, uses), `Styles now start from ${template.name}`);
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
        <span data-mode-name className="min-w-0 flex-1 truncate font-semibold">Styles</span>
        <AgentChips projectId={projectId} />
        {unused.length > 0 && (
          <Button
            variant="ghost"
            icon={Eraser}
            title={unused.map((t) => `--${t.name}`).join("\n")}
            onClick={() => editor.edit((now) => removeTokens(now, unused.map((t) => t.name)), unused.length === 1 ? "Removed 1 unused token" : `Removed ${unused.length} unused tokens`)}
          >
            Remove unused ({unused.length})
          </Button>
        )}
        <Menu
          align="right"
          width={430}
          entries={[
            { kind: "header", label: "Start from. Tokens your design uses are kept." },
            ...STYLE_TEMPLATES.map((t) => ({ key: t.id, label: t.name, hint: t.detail, onSelect: () => start(t.id) })),
          ]}
          trigger={({ toggle }) => (
            <Button variant="ghost" icon={LayoutTemplate} onClick={toggle}>
              Template
            </Button>
          )}
        />
        <Button variant="ghost" icon={AgentIcon} onClick={() => draftChat("Change the styles so ")} title="The chat knows these styles are open">
          Ask an agent
        </Button>
        <Button variant="ghost" icon={Code} onClick={() => openFile({ root, path: "design/styles.css" }, { mode: "beside" })}>
          View code
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto p-6">
        <p className="m-0 max-w-[620px] leading-[1.5] text-ink-2">
          The tokens every component and page here uses, from <span className="font-mono text-[12px]">design/styles.css</span>. Change one and everything that
          uses it follows. Renaming one renames it there too.
        </p>
        {tokens.length > 0 && <Themes projectId={projectId} root={root} css={css} editor={editor} />}
        {theme && (
          <p className="m-0 max-w-[620px] leading-[1.5] text-ink-2">
            Changes below are only for {theme.name}. Everything it doesn't change stays as in the default. To add, rename or delete a token, choose Default.
          </p>
        )}
        {!tokens.length && <p className="m-0 text-ink-3">No tokens yet. Start from a template, add your own, or ask an agent to set them up from your app.</p>}
        {SECTIONS.map(({ kind, label, add, prefix, value }) => {
          const mine = tokens.filter((t) => t.kind === kind);
          if (!mine.length && (!add || theme)) return null;
          return (
            <div key={kind} className="flex max-w-[860px] flex-col">
              <div className="flex h-8 items-center justify-between pb-1">
                <h2 className="m-0 text-[12.5px] font-semibold text-ink">{label}</h2>
                {add && !theme && (
                  <Button variant="ghost" icon={Plus} onClick={() => setAdding(kind)}>
                    Add {add}
                  </Button>
                )}
              </div>
              {/* Lined up with the values in the rows. */}
              {kind === "color" && mine.some((t) => t.dark !== null) && (
                <div className="flex items-center gap-3 pb-1 text-[11.5px] text-ink-3">
                  <span className="w-[210px] min-w-0 shrink">Name</span>
                  <span className="flex min-w-0 flex-1 gap-2">
                    <span className="flex-1">Light</span>
                    <span className="flex-1">Dark</span>
                  </span>
                  <span className="w-[84px] shrink-0" />
                </div>
              )}
              {mine.map((token) => (
                <TokenRow
                  key={`${look.theme}:${token.name}`}
                  theme={look.theme}
                  token={token}
                  tokens={tokens}
                  uses={usesOf(uses, token.name)}
                  editor={editor}
                />
              ))}
              {adding === kind && !theme && (
                <div className="flex min-h-10 items-center border-t border-line py-1.5">
                  <span className="flex w-[260px]">
                    <NameField
                      value={startOf(mine, prefix)}
                      taken={tokens.map((t) => t.name)}
                      onDone={(name) => {
                        setAdding(null);
                        if (name) editor.edit((now) => addToken(now, name, value, kind));
                      }}
                    />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
