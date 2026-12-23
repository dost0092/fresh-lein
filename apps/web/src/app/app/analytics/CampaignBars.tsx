"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { name: string; value: number; display: string };

export default function CampaignBars({ rows, label }: { rows: Point[]; label: string }) {
  return (
    <div role="img" aria-label={label + ". " + rows.map(r => r.name + ": " + r.display).join(". ")}>
      <ResponsiveContainer width="100%" height={rows.length * 44 + 20}>
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 62, top: 10, bottom: 10 }}>
          <CartesianGrid horizontal={false} stroke="var(--line)" strokeDasharray="2 4" />
          <XAxis type="number" hide domain={[0, (max: number) => max || 1]} />
          <YAxis type="category" dataKey="name" width={109} interval={0} axisLine={false} tickLine={false}
            tickFormatter={(name: string) => name.length > 13 ? name.slice(0,12) + "…" : name}
            tick={{ fill:"var(--fg-2)", fontSize:12 }} />
          <Tooltip cursor={{ fill:"var(--bg-3)" }} contentStyle={{ background:"var(--bg-2)", border:"1px solid var(--line)", borderRadius:6, fontSize:13, maxWidth:210, overflowWrap:"anywhere" }}
            itemStyle={{ color:"var(--fg)" }} formatter={(_, __, item) => [item.payload.display, label]} />
          <Bar dataKey="value" fill="var(--signal)" barSize={15} radius={[0,3,3,0]} isAnimationActive={false}>
            <LabelList dataKey="display" position="right" fill="var(--fg)" fontSize={12} offset={7} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
