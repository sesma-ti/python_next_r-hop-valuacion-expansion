"use client";

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function MatrixScatter({ data }: { data: any[] }) {
  return (
    <div className="w-full h-96">
      <ResponsiveContainer>
        <ScatterChart>
          <CartesianGrid />
          <XAxis type="number" dataKey="struct_z" name="Structural Z" />
          <YAxis type="number" dataKey="cycle_z" name="Cycle Z" />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={data} fill="#16a34a" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
