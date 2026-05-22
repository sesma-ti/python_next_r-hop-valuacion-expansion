export default function Card({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-slate-800/60 backdrop-blur rounded-2xl border border-slate-700 p-8 space-y-6 shadow-lg">
      {title && (
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          {title}
        </h2>
      )}
      {children}
    </div>
  );
}
