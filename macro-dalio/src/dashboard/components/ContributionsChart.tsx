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

const COLORS = [
  "#60A5FA", // blue
  "#34D399", // green
  "#F472B6", // pink
  "#FBBF24", // yellow
  "#A78BFA", // purple
  "#F87171", // red
]

export default function ContributionsChart({ data }: { data: any[] }) {
  const keys = Object.keys(data[0]).filter(k => k !== "year");

  return (
    <div className="w-full h-96">
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={data}>
          <CartesianGrid stroke="#1f2937" />
          <XAxis dataKey="year" stroke="#9CA3AF" />
          <YAxis stroke="#9CA3AF" />
          <Tooltip contentStyle={{ backgroundColor: "#111827", border: "none" }} />
          <Legend />

          {keys.map((key, index) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={COLORS[index % COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
