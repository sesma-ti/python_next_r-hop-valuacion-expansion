"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";

export default function DebtCycleChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) return null;

  const DEBT_SCORE_COLOR = "#8B5CF6";   // violeta
  const SHORT_CYCLE_COLOR = "#EF4444";  // rojo
  const LONG_CYCLE_COLOR = "#3B82F6";   // azul

  return (
    <div className="w-full h-96 bg-gray-900 rounded-2xl p-6 shadow-lg">
      <ResponsiveContainer>
        <LineChart
          data={data}
          margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
        >
          
          {/* Grid dark */}
          <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />

          {/* Línea 0 negra continua */}
          <ReferenceLine
            y={0}
            stroke="#000000"
            strokeWidth={2}
          />

          {/* Eje X */}
          <XAxis
            dataKey="year"
            stroke="#9CA3AF"
            tick={{ fill: "#9CA3AF" }}
          />

          {/* Eje Y */}
          <YAxis
            stroke="#9CA3AF"
            tick={{ fill: "#9CA3AF" }}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "none",
              borderRadius: "8px",
              color: "#E5E7EB",
            }}
          />

          <Legend wrapperStyle={{ color: "#E5E7EB" }} />

          {/* Debt Cycle Score - violeta continua */}
          <Line
            type="monotone"
            dataKey="debt_cycle_score"
            stroke={DEBT_SCORE_COLOR}
            strokeWidth={3}
            dot={false}
            name="Debt Cycle Score"
          />

          {/* Long Cycle - azul punteada */}
          <Line
            type="monotone"
            dataKey="long_cycle_z"
            stroke={LONG_CYCLE_COLOR}
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            name="Long Cycle"
          />

          {/* Short Cycle - roja punteada */}
          <Line
            type="monotone"
            dataKey="short_cycle_score"
            stroke={SHORT_CYCLE_COLOR}
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            name="Short Cycle"
          />

        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
