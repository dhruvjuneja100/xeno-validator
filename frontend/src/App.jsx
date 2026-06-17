// ─────────────────────────────────────────────
// App.jsx — Main component
// Controls which screen is shown:
//   1. Upload screen (default)
//   2. Loading screen (while validating)
//   3. Results screen (after validation)
// ─────────────────────────────────────────────
import { useState } from "react";
import Uploader from "./Uploader";
import Results from "./Results";

export default function App() {
  // State controls what we show on screen
  const [results, setResults] = useState(null);   // null = no results yet
  const [loading, setLoading] = useState(false);  // true = show spinner

  // Called by Uploader when backend responds
  const handleResults = (data) => {
    setResults(data);
  };

  // Reset everything — go back to upload screen
  const handleReset = () => {
    setResults(null);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">

      {/* ── Header ───────────────────────────── */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">✦</span>
            </div>
            <div>
              <h1 className="text-slate-800 font-bold text-lg leading-none">
                Xeno Validator
              </h1>
              <p className="text-slate-400 text-xs mt-0.5">
                Transaction Data Validation Platform
              </p>
            </div>
          </div>

          {/* Show "New Upload" button only on results screen */}
          {results && (
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700
                text-white rounded-xl text-sm font-medium transition-colors"
            >
              <span>+</span> New Upload
            </button>
          )}
        </div>
      </header>

      {/* ── Main Content ─────────────────────── */}
      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600
              rounded-full animate-spin" />
            <div className="text-center">
              <p className="text-slate-700 font-semibold text-lg">Validating your data...</p>
              <p className="text-slate-400 text-sm mt-1">
                Checking phone numbers, dates, and data integrity
              </p>
            </div>
          </div>
        )}

        {/* Upload Screen — shown when no results yet and not loading */}
        {!loading && !results && (
          <div className="max-w-2xl mx-auto">
            {/* Hero text */}
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-slate-800 mb-3">
                Validate Transaction Data
              </h2>
              <p className="text-slate-500 text-base leading-relaxed">
                Upload a CSV file containing order, product, and payment data.
                We'll validate phone numbers by country, check date formats,
                and generate a clean output file.
              </p>
            </div>

            {/* What we validate — info cards */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <InfoCard
                icon="📱"
                title="Phone Validation"
                desc="Country-specific rules (India: 10 digits, Singapore: 8 digits)"
              />
              <InfoCard
                icon="📅"
                title="Date Validation"
                desc="Accepts YYYY-MM-DD, DD/MM/YYYY and more formats"
              />
              <InfoCard
                icon="🔍"
                title="Data Integrity"
                desc="Checks required fields, amounts, and duplicates"
              />
            </div>

            {/* Uploader component */}
            <Uploader onResults={handleResults} onLoading={setLoading} />
          </div>
        )}

        {/* Results Screen */}
        {!loading && results && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-800">
                Validation Complete
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Here's a breakdown of your transaction data
              </p>
            </div>
            <Results data={results} />
          </div>
        )}
      </main>

      {/* ── Footer ───────────────────────────── */}
      <footer className="text-center py-8 text-slate-400 text-xs">
        Built for Xeno Implementation Internship Assignment — Dhruv Juneja
      </footer>
    </div>
  );
}

// ── Small info card ────────────────────────────
function InfoCard({ icon, title, desc }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center shadow-sm">
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-slate-700 font-semibold text-sm mb-1">{title}</p>
      <p className="text-slate-400 text-xs leading-relaxed">{desc}</p>
    </div>
  );
}
