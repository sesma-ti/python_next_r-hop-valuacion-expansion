"use client";

import { countries } from "@/lib/countries";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 px-8 py-16">
      
      <div className="max-w-5xl mx-auto">

        <h1 className="text-4xl font-bold mb-12 text-center tracking-tight">
          Macro Structural Dashboard
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {countries.map((country) => (
            <Link
              key={country.code}
              href={`/${country.code}`}
              className="bg-gray-900 hover:bg-gray-800 transition-all duration-200 p-6 rounded-2xl shadow-lg border border-gray-800 hover:border-indigo-500"
            >
              <div className="text-2xl mb-2">{country.flag}</div>
            
              <div className="text-lg font-semibold">{country.name}</div>

              <div className="text-sm text-gray-400 mt-2 uppercase tracking-wider">
                {country.code}
              </div>
            </Link>
          ))}
        </div>

      </div>
    </main>
  );
}
