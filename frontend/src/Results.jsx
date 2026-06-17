// ─────────────────────────────────────────────
// Results.jsx
// Shows validation summary, detected columns,
// error table, and download buttons
// ─────────────────────────────────────────────

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Results({ data }) {
  const { summary, cleaned_file, error_file, chunks, error_preview, columns, detected_columns } = data;

  const handleDownload = (filename) => {
    window.open(`${API_URL}/download/${filename}`, "_blank");
  };

  const passRate = parseFloat(summary.pass_rate);
  const passColor = passRate >= 90 ? "text-green-600" : passRate >= 70 ? "text-yellow-600" : "text-red-600";
  const passBarColor = passRate >= 90 ? "bg-green-500" : passRate >= 70 ? "bg-yellow-500" : "bg-red-500";

  // Build readable list of auto-detected columns
  const detectedList = detected_columns
    ? Object.entries(detected_columns)
        .filter(([, val]) => val !== null)
        .map(([key, val]) => ({
          label: key.replace("Col", "").replace(/([A-Z])/g, " $1").trim(),
          column: val,
        }))
    : [];

  return (
    <div className="w-full space-y-6 mt-8">

      {/* ── Summary Cards ───────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard label="Total Rows"   value={summary.total_rows}   icon="📊" color="bg-slate-50 border-slate-200" />
        <SummaryCard label="Valid Rows"   value={summary.valid_rows}   icon="✅" color="bg-green-50 border-green-200"  valueColor="text-green-600" />
        <SummaryCard label="Invalid Rows" value={summary.invalid_rows} icon="❌" color="bg-red-50 border-red-200"     valueColor="text-red-600" />
        <SummaryCard label="Pass Rate"    value={summary.pass_rate}    icon="🎯" color="bg-blue-50 border-blue-200"   valueColor={passColor} />
      </div>

      {/* ── Pass Rate Bar ────────────────────── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-slate-600">Validation Pass Rate</span>
          <span className={`text-sm font-bold ${passColor}`}>{summary.pass_rate}</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-700 ${passBarColor}`}
            style={{ width: summary.pass_rate }}
          />
        </div>
      </div>

      {/* ── Auto-Detected Columns ────────────── */}
      {detectedList.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="text-slate-700 font-semibold mb-3 flex items-center gap-2">
            <span>🔎</span> Auto-Detected Columns
            <span className="text-xs font-normal text-slate-400">
              (validator auto-mapped your CSV columns)
            </span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {detectedList.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 px-3 py-1.5
                bg-blue-50 border border-blue-200 rounded-full text-xs">
                <span className="text-blue-400 capitalize">{item.label}:</span>
                <span className="text-blue-700 font-semibold">{item.column}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-3">
            ✨ Works with any CSV — phone, date, amount, email columns are auto-detected by name
          </p>
        </div>
      )}

      {/* ── Download Section ─────────────────── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h3 className="text-slate-700 font-semibold mb-4 flex items-center gap-2">
          <span>📥</span> Download Files
        </h3>

        <div className="flex flex-wrap gap-3">
          {chunks.length > 0 ? (
            chunks.map((chunk, i) => (
              <button
                key={i}
                onClick={() => handleDownload(chunk.file)}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700
                  text-white rounded-xl text-sm font-medium transition-colors"
              >
                <span>⬇️</span> Cleaned — {chunk.name}
              </button>
            ))
          ) : (
            <button
              onClick={() => handleDownload(cleaned_file)}
              className="flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700
                text-white rounded-xl text-sm font-medium transition-colors"
            >
              <span>⬇️</span> Download Cleaned CSV ({summary.valid_rows} rows)
            </button>
          )}

          {error_file && (
            <button
              onClick={() => handleDownload(error_file)}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-500 hover:bg-red-600
                text-white rounded-xl text-sm font-medium transition-colors"
            >
              <span>⬇️</span> Download Error Report ({summary.invalid_rows} rows)
            </button>
          )}
        </div>

        {chunks.length > 0 && (
          <p className="mt-3 text-xs text-slate-400">
            ℹ️ File was large ({summary.valid_rows} valid rows) — automatically split into {chunks.length} chunks of 1000 rows each.
          </p>
        )}
      </div>

      {/* ── Error Preview Table ───────────────── */}
      {error_preview && error_preview.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="text-slate-700 font-semibold mb-4 flex items-center gap-2">
            <span>🔍</span> Invalid Rows Preview
            <span className="text-xs font-normal text-slate-400">
              (showing first {error_preview.length} of {summary.invalid_rows})
            </span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-3 py-2.5 text-slate-500 font-medium text-xs">Row #</th>
                  {columns?.slice(0, 5).map((col) => (
                    <th key={col} className="text-left px-3 py-2.5 text-slate-500 font-medium text-xs">
                      {col}
                    </th>
                  ))}
                  <th className="text-left px-3 py-2.5 text-red-500 font-medium text-xs">
                    Validation Errors
                  </th>
                </tr>
              </thead>
              <tbody>
                {error_preview.map((row, i) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-red-50 transition-colors">
                    <td className="px-3 py-2.5 text-slate-400 text-xs">{row.row_number}</td>
                    {columns?.slice(0, 5).map((col) => (
                      <td key={col} className="px-3 py-2.5 text-slate-600 text-xs max-w-[120px] truncate">
                        {row[col] || <span className="text-red-300 italic">empty</span>}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-red-500 text-xs max-w-[280px]">
                      {row.validation_errors}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, icon, color, valueColor = "text-slate-800" }) {
  return (
    <div className={`border rounded-2xl p-4 ${color}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <span className="text-xs text-slate-500 font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
    </div>
  );
}
