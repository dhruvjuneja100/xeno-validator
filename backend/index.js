// ─────────────────────────────────────────────
// index.js — Express Server
// This is the entry point of our backend
// It handles HTTP requests from the React frontend
// ─────────────────────────────────────────────

const express = require("express");
const multer = require("multer");
const csvParser = require("csv-parser");
const { format } = require("@fast-csv/format");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { validateRows, splitIntoChunks } = require("./validator");

const app = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────
// MIDDLEWARE SETUP
// Middleware = functions that run on every request
// before it reaches our route handlers
// ─────────────────────────────────────────────

// CORS — allows our React frontend (different URL) to call this backend
// Without this, browser blocks cross-origin requests for security
app.use(cors({
  origin: "*", // In production you'd put your Vercel URL here
  methods: ["GET", "POST"],
}));

// Parse JSON bodies
app.use(express.json());

// ─────────────────────────────────────────────
// MULTER SETUP — File Upload Handler
// Multer intercepts multipart/form-data requests
// (that's the format browsers use for file uploads)
// ─────────────────────────────────────────────
const uploadDir = path.join(__dirname, "uploads");
const outputDir = path.join(__dirname, "outputs");

// Create directories if they don't exist
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  // Give each uploaded file a unique name using uuid
  // This prevents conflicts if two users upload at the same time
  filename: (req, file, cb) => cb(null, `${uuidv4()}-${file.originalname}`),
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    // Only allow CSV files
    if (!file.originalname.match(/\.(csv)$/i)) {
      return cb(new Error("Only CSV files are allowed"), false);
    }
    cb(null, true);
  },
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
});

// ─────────────────────────────────────────────
// HELPER — Parse CSV file into array of row objects
// Returns a Promise because file reading is async
// ─────────────────────────────────────────────
function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csvParser()) // csv-parser converts each row to a JS object
      .on("data", (row) => rows.push(row))
      .on("end", () => resolve(rows))
      .on("error", reject);
  });
}

// ─────────────────────────────────────────────
// HELPER — Write array of rows back to a CSV file
// ─────────────────────────────────────────────
function writeCSV(filePath, rows) {
  return new Promise((resolve, reject) => {
    const writeStream = fs.createWriteStream(filePath);
    const csvStream = format({ headers: true });

    csvStream.pipe(writeStream);
    rows.forEach((row) => csvStream.write(row));
    csvStream.end();

    writeStream.on("finish", resolve);
    writeStream.on("error", reject);
  });
}

// ─────────────────────────────────────────────
// ROUTE 1 — Health Check
// GET /health
// Just to confirm backend is running
// Render uses this to know the server is alive
// ─────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Xeno Validator is running" });
});

// ─────────────────────────────────────────────
// ROUTE 2 — Main Validation Endpoint
// POST /validate
// Frontend sends CSV file here
// We validate it and return results + download links
// ─────────────────────────────────────────────
app.post("/validate", upload.single("file"), async (req, res) => {
  // upload.single("file") means we expect ONE file
  // with the field name "file" in the form data

  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  try {
    const sessionId = uuidv4(); // unique ID for this validation session
    const uploadedFilePath = req.file.path;

    // Step 1 — Parse the uploaded CSV into JS objects
    // e.g. [{ order_id: "1", product_id: "P1", amount: "500", ... }, ...]
    const rows = await parseCSV(uploadedFilePath);

    if (rows.length === 0) {
      return res.status(400).json({ error: "CSV file is empty" });
    }

    // Step 2 — Run validation on all rows
    // This calls our validator.js logic
    const { cleanedRows, errorRows, summary, detectedColumns } = validateRows(rows);

    // Step 3 — Write cleaned output CSV
    const cleanedFileName = `cleaned_${sessionId}.csv`;
    const cleanedFilePath = path.join(outputDir, cleanedFileName);
    await writeCSV(cleanedFilePath, cleanedRows);

    // Step 4 — Write error report CSV (rows that failed)
    let errorFileName = null;
    if (errorRows.length > 0) {
      errorFileName = `errors_${sessionId}.csv`;
      await writeCSV(path.join(outputDir, errorFileName), errorRows);
    }

    // Step 5 — Handle chunking for large files
    // If cleaned rows > 1000, split into chunks
    const chunkFiles = [];
    if (cleanedRows.length > 1000) {
      const chunks = splitIntoChunks(cleanedRows, 1000);

      for (let i = 0; i < chunks.length; i++) {
        const chunkFileName = `chunk_${i + 1}_${sessionId}.csv`;
        await writeCSV(path.join(outputDir, chunkFileName), chunks[i]);
        chunkFiles.push({
          name: `Part ${i + 1} (rows ${i * 1000 + 1}–${Math.min((i + 1) * 1000, cleanedRows.length)})`,
          file: chunkFileName,
        });
      }
    }

    // Step 6 — Clean up uploaded file (we don't need it anymore)
    fs.unlinkSync(uploadedFilePath);

    // Step 7 — Send response back to frontend
    res.json({
      success: true,
      summary,
      columns: Object.keys(rows[0]),
      detected_columns: detectedColumns, // tells frontend what was auto-detected
      cleaned_file: cleanedFileName,
      error_file: errorFileName,
      chunks: chunkFiles,
      error_preview: errorRows.slice(0, 50),
    });

  } catch (err) {
    console.error("Validation error:", err);
    res.status(500).json({ error: "Validation failed: " + err.message });
  }
});

// ─────────────────────────────────────────────
// ROUTE 3 — File Download
// GET /download/:filename
// Frontend calls this to download cleaned CSV
// ─────────────────────────────────────────────
app.get("/download/:filename", (req, res) => {
  const filePath = path.join(outputDir, req.params.filename);

  // Security check — make sure file exists
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found or expired" });
  }

  // res.download sends the file as an attachment
  // This triggers browser's "Save file" dialog
  res.download(filePath, req.params.filename, (err) => {
    if (err) {
      res.status(500).json({ error: "Download failed" });
    }
  });
});

// ─────────────────────────────────────────────
// START THE SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Xeno Validator backend running on port ${PORT}`);
});
