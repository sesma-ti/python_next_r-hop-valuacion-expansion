"use client";

export default function DataTable({ data }: { data: any[] }) {
  if (!data.length) return null;

  const columns = Object.keys(data[0]);

  return (
<div className="overflow-auto rounded-xl border border-slate-700">
  <table className="min-w-full text-sm">
    <thead className="bg-slate-800 text-slate-400 uppercase text-xs tracking-wider">
      <tr>
        {columns.map(col => (
          <th key={col} className="px-4 py-3 text-left font-medium">
            {col}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-800">
      {data.map((row, i) => (
        <tr key={i} className="hover:bg-slate-800/40">
          {columns.map(col => (
            <td key={col} className="px-4 py-2 text-slate-300">
              {typeof row[col] === "number"
                ? row[col].toFixed(3)
                : row[col]}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
</div>

  );
}
