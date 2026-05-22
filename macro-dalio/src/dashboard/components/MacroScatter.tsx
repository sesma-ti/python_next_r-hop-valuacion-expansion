"use client";

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ZAxis,
  ReferenceLine,
  Line,
  LabelList,
} from "recharts";

export default function MacroScatter({ data }: { data: any[] }) {
  if (!data || data.length === 0) return null;

  const lastIndex = data.length - 1;

  const ROUTE_COLOR = "#60A5FA";
  const POINT_COLOR = "#93C5FD";
  const LAST_POINT_COLOR = "#F59E0B";

  return (
    <div className="w-full h-[500px] bg-gray-900 rounded-2xl p-6 shadow-lg">
      <ResponsiveContainer>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 40 }}>

          {/* Grid */}
          <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />

          {/* Líneas 0 */}
          <ReferenceLine x={0} stroke="#F87171" strokeWidth={2} strokeDasharray="4 4" />
          <ReferenceLine y={0} stroke="#F87171" strokeWidth={2} strokeDasharray="4 4" />

          {/* Eje X */}
          <XAxis
            type="number"
            dataKey="struct_z"
            stroke="#9CA3AF"
            tick={{ fill: "#9CA3AF" }}
            label={{
              value: "Estabilidad Estructural",
              position: "insideBottom",
              offset: -10,
              fill: "#E5E7EB",
            }}
          />

          {/* Eje Y */}
          <YAxis
            type="number"
            dataKey="cycle_z"
            stroke="#9CA3AF"
            tick={{ fill: "#9CA3AF" }}
            label={{
              value: "Uso de Deuda",
              angle: -90,
              position: "insideLeft",
              fill: "#E5E7EB",
            }}
          />

          <ZAxis dataKey="year" range={[80, 80]} />

          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{
              backgroundColor: "#111827",
              border: "none",
              borderRadius: "8px",
              color: "#E5E7EB",
            }}
          />

          {/* Línea ruta */}
          <Line
            type="monotone"
            dataKey="cycle_z"
            data={data}
            stroke={ROUTE_COLOR}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />

          {/* Puntos históricos */}
          <Scatter data={data.slice(0, lastIndex)} fill={POINT_COLOR}>
            <LabelList
              dataKey="year"
              position="top"
              style={{ fill: "#CBD5E1", fontSize: 12 }}
            />
          </Scatter>

          {/* Último punto destacado */}
          <Scatter
            data={[data[lastIndex]]}
            fill={LAST_POINT_COLOR}
            shape="circle"
          >
            <LabelList
              dataKey="year"
              position="top"
              style={{ fill: "#FCD34D", fontSize: 13, fontWeight: 600 }}
            />
          </Scatter>

        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
