"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

export default function StructuralNormalizedChart({ data }: { data: any[] }) {
  const keys = Object.keys(data[0]).filter(k => k !== "year");

  return (
    <div className="w-full h-96">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis domain={[0, 1]} />
          <Tooltip />
          <Legend />
          {keys.map((key) => (
            <Line key={key} type="monotone" dataKey={key} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
