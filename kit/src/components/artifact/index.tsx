// FlowADE's own pieces, for what most artifacts need around shadcn's components.
import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "cn";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** The artifact's outer shell: padding, an optional heading, and controls beside it. */
export function Page({
  title,
  description,
  actions,
  className,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <main className={cn("flex flex-col gap-4 p-4 sm:p-5", className)}>
      {(title || description || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {title && <h1 className="text-lg leading-tight font-semibold tracking-tight">{title}</h1>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </main>
  );
}

/** A titled part of the page. */
export function Section({
  title,
  description,
  actions,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Lays out Stats, as many across as fit. */
export function StatGrid({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3", className)} {...props} />;
}

/** One number with its name. `trend` says whether the change is good, not which way it went. */
export function Stat({
  label,
  value,
  change,
  trend = "neutral",
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  change?: React.ReactNode;
  trend?: "good" | "bad" | "neutral";
  className?: string;
}) {
  return (
    <Card className={cn("gap-1 px-4 py-3 shadow-none", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xl leading-tight font-semibold tracking-tight">{value}</span>
      {change && (
        <span
          className={cn(
            "text-xs",
            trend === "bad" ? "text-destructive" : trend === "good" ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {change}
        </span>
      )}
    </Card>
  );
}

export type Column<Row> = {
  /** The field it shows and sorts by. */
  key: string & keyof Row;
  label?: React.ReactNode;
  align?: "left" | "right";
  /** Draws the cell. Sorting and searching still use the field. */
  render?: (row: Row) => React.ReactNode;
};

/** A table that sorts by any column, with an optional search box. */
export function DataTable<Row extends Record<string, unknown>>({
  columns,
  rows,
  searchable = false,
  placeholder = "Search",
  empty = "Nothing matches.",
  className,
}: {
  columns: Column<Row>[];
  rows: Row[];
  searchable?: boolean;
  placeholder?: string;
  empty?: React.ReactNode;
  className?: string;
}) {
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<{ key: string; down: boolean } | null>(null);
  const q = query.trim().toLowerCase();
  const shown = rows.filter((row) => !q || columns.some((c) => String(row[c.key] ?? "").toLowerCase().includes(q)));
  if (sort)
    shown.sort((a, b) => {
      const [x, y] = [a[sort.key], b[sort.key]];
      const order =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x ?? "").localeCompare(String(y ?? ""), undefined, { numeric: true });
      return sort.down ? -order : order;
    });

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      {searchable && (
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} className="pl-8" />
        </div>
      )}
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columns.map((column) => {
                const on = sort?.key === column.key;
                const Icon = !on ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp;
                return (
                  <TableHead key={column.key} aria-sort={!on ? "none" : sort.down ? "descending" : "ascending"}>
                    <button
                      type="button"
                      onClick={() => setSort(on && sort.down ? null : { key: column.key, down: on })}
                      className={cn("flex w-full items-center gap-1", column.align === "right" && "justify-end")}
                    >
                      {column.label ?? column.key}
                      <Icon className={cn("size-3", on ? "text-foreground" : "text-muted-foreground/60")} />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((row, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={cn("align-top whitespace-normal", column.align === "right" && "text-right tabular-nums")}
                  >
                    {column.render ? column.render(row) : String(row[column.key] ?? "")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!shown.length && (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-6 text-center text-muted-foreground">
                  {empty}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
