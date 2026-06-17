// ─────────────────────────────────────────────
// Uploader.jsx
// Handles drag-and-drop + click to upload CSV
// Sends file to backend and returns results
// ─────────────────────────────────────────────
import { useState, useRef } from "react";
import axios from "axios";

// Backend URL — when deployed this will be your Render URL
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Uploader({ onResults, onLoading }) {
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  // ── Handle drag events ──────────────────────
  const handleDragOver = (e) => {
    e.preventDefault(); // prevent browser from opening the file
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  // ── Handle file selection ───────────────────
  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  };

  // ── Validate and upload file ────────────────
  const handleFile = async (file) => {
    setError(null);

    // Client-side check before even sending to backend
    if (!file.name.endsWith(".csv")) {
      setError("Please upload a CSV file only.");
      return;
    }

    setFileName(file.name);
    onLoading(true);

    try {
      // FormData is how browsers send files over HTTP
      // We attach the file with the key "file"
      // Backend's multer looks for this exact key
      const formData = new FormData();
      formData.append("file", file);

      // POST request to backend /validate endpoint
      const response = await axios.post(`${API_URL}/validate`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Pass results up to App.jsx
      onResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Upload failed. Please try again.");
    } finally {
      onLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Drag and Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
        className={`
          border-2 border-dashed rounded-2xl p-16 text-center cursor-pointer
          transition-all duration-200
          ${dragging
            ? "border-blue-500 bg-blue-50 scale-[1.01]"
            : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50"
          }
        `}
      >
        {/* Upload Icon */}
        <div className="flex flex-col items-center gap-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl
            ${dragging ? "bg-blue-100" : "bg-white shadow-md"}`}>
            📂
          </div>

          {fileName ? (
            <div>
              <p className="text-blue-600 font-semibold text-lg">{fileName}</p>
              <p className="text-slate-400 text-sm mt-1">Click to change file</p>
            </div>
          ) : (
            <div>
              <p className="text-slate-700 font-semibold text-lg">
                Drop your CSV file here
              </p>
              <p className="text-slate-400 text-sm mt-1">
                or click to browse — max 50MB
              </p>
            </div>
          )}

          <span className="px-4 py-1.5 bg-white border border-slate-200 rounded-full
            text-xs text-slate-500 font-medium shadow-sm">
            CSV files only
          </span>
        </div>

        {/* Hidden file input — triggered by clicking the div */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl
          text-red-600 text-sm flex items-center gap-2">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
