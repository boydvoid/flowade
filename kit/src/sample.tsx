// What Settings shows a theme on: the pieces artifacts use most, together.
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Check, Plus } from "lucide-react";
import { DataTable, Page, Stat, StatGrid } from "@/components/artifact";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const weeks = [
  { week: "Mon", web: 42, phone: 24 },
  { week: "Tue", web: 58, phone: 31 },
  { week: "Wed", web: 49, phone: 38 },
  { week: "Thu", web: 71, phone: 44 },
  { week: "Fri", web: 63, phone: 52 },
];
const rows = [
  { task: "Pairing by code", owner: "Ada", days: 2, state: "Done" },
  { task: "Offline edits", owner: "Lin", days: 5, state: "Building" },
  { task: "Export to CSV", owner: "Sam", days: 1, state: "Late" },
];

export function Sample() {
  return (
    <Page
      title="Launch week"
      description="A sample of what artifacts are made of."
      actions={
        <>
          <Button variant="outline" size="sm">
            Share
          </Button>
          <Button size="sm">
            <Plus /> Add task
          </Button>
        </>
      }
    >
      <StatGrid>
        <Stat label="Sessions" value="1,284" change="12% more than last week" trend="good" />
        <Stat label="Open tasks" value="7" change="3 due today" />
        <Stat label="Failed builds" value="2" change="Up from 0" trend="bad" />
      </StatGrid>
      <Tabs defaultValue="chart">
        <TabsList>
          <TabsTrigger value="chart">Chart</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>
        <TabsContent value="chart">
          <Card className="gap-3 py-4 shadow-none">
            <CardHeader className="px-4">
              <CardTitle className="text-sm">Sessions by day</CardTitle>
            </CardHeader>
            <CardContent className="px-4">
              <ChartContainer
                className="h-40 w-full"
                config={{ web: { label: "Web", color: "var(--chart-1)" }, phone: { label: "Phone", color: "var(--chart-2)" } }}
              >
                <BarChart data={weeks} barGap={2}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="web" fill="var(--color-web)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="phone" fill="var(--color-phone)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="tasks">
          <DataTable
            rows={rows}
            columns={[
              { key: "task", label: "Task" },
              { key: "owner", label: "Owner" },
              { key: "days", label: "Days", align: "right" },
              {
                key: "state",
                label: "State",
                render: (row) => (
                  <Badge variant={row.state === "Late" ? "destructive" : row.state === "Done" ? "secondary" : "outline"}>
                    {row.state === "Done" && <Check />}
                    {row.state}
                  </Badge>
                ),
              },
            ]}
          />
        </TabsContent>
      </Tabs>
      <div className="flex items-center gap-3">
        <Input placeholder="Filter by owner" />
        <label className="flex shrink-0 items-center gap-2 text-sm">
          <Switch defaultChecked /> Only mine
        </label>
      </div>
    </Page>
  );
}
