import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-900 text-slate-200">
        <div className="min-h-screen flex flex-col">

          <header className="border-b border-slate-800 bg-slate-900">
            <div className="max-w-7xl mx-auto px-8 py-5 flex justify-between items-center">
              <h1 className="text-lg font-semibold tracking-wide text-slate-100">
                HOP - Valuación de Expansión
              </h1>
            </div>
          </header>

          <main className="flex-1 max-w-7xl mx-auto px-8 py-12">
            {children}
          </main>

        </div>
      </body>
    </html>
  );
}
