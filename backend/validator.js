// ─────────────────────────────────────────────
// validator.js — Smart Flexible Validation Logic
// Auto-detects columns from ANY CSV structure
// ─────────────────────────────────────────────

// ── PHONE RULES CONFIG ────────────────────────
// Adding a new country = just add one line here
const PHONE_RULES = {
  IN:  { digits: 10, name: "India" },
  SG:  { digits: 8,  name: "Singapore" },
  US:  { digits: 10, name: "USA" },
  UK:  { digits: 10, name: "UK" },
  AU:  { digits: 9,  name: "Australia" },
  AE:  { digits: 9,  name: "UAE" },
  MY:  { digits: 10, name: "Malaysia" },
  PH:  { digits: 10, name: "Philippines" },
};

// ── DATE FORMATS ACCEPTED ─────────────────────
const DATE_FORMATS = [
  /^\d{4}-\d{2}-\d{2}$/,        // YYYY-MM-DD
  /^\d{2}\/\d{2}\/\d{4}$/,      // DD/MM/YYYY
  /^\d{2}-\d{2}-\d{4}$/,        // DD-MM-YYYY
  /^\d{4}\/\d{2}\/\d{2}$/,      // YYYY/MM/DD
  /^\d{2}\.\d{2}\.\d{4}$/,      // DD.MM.YYYY
  /^\d{4}\.\d{2}\.\d{2}$/,      // YYYY.MM.DD
];

// ─────────────────────────────────────────────
// COLUMN DETECTOR
// Looks at the actual column names in the CSV
// and maps them to what we want to validate
// This is the key to making it flexible!
//
// Example:
//   CSV has "phone_number" → maps to phoneCol
//   CSV has "mobile"       → also maps to phoneCol
//   CSV has "order_date"   → maps to dateCol
//   CSV has "created_at"   → also maps to dateCol
// ─────────────────────────────────────────────
function detectColumns(columns) {
  const cols = columns.map(c => c.toLowerCase().trim());

  // Helper — finds first matching column name from a list of possibilities
  const find = (possibilities) => {
    for (const p of possibilities) {
      const match = columns.find(c => c.toLowerCase().trim() === p);
      if (match) return match;
    }
    // Also try partial match — e.g. "customer_phone_number" contains "phone"
    for (const p of possibilities) {
      const match = columns.find(c => c.toLowerCase().includes(p));
      if (match) return match;
    }
    return null;
  };

  return {
    // Phone column — any of these names work
    phoneCol: find(["phone", "phone_number", "mobile", "mobile_number", "contact", "telephone", "tel"]),

    // Country code column
    countryCol: find(["country_code", "country", "countrycode", "nation", "region_code"]),

    // Date column — any of these names work
    dateCol: find(["order_date", "date", "transaction_date", "created_at", "signup_date",
                   "purchase_date", "booking_date", "timestamp", "datetime", "invoice_date"]),

    // Amount column — any of these names work
    amountCol: find(["amount", "order_amount", "total", "price", "value",
                     "total_amount", "transaction_amount", "cost", "payment_amount"]),

    // ID column — used to check for duplicates
    idCol: find(["order_id", "id", "transaction_id", "customer_id", "invoice_id",
                 "booking_id", "ref_id", "reference_id"]),

    // Email column
    emailCol: find(["email", "email_address", "mail", "user_email", "customer_email"]),

    // Payment mode column
    paymentCol: find(["payment_mode", "payment_method", "payment_type",
                      "mode_of_payment", "pay_mode", "transaction_type"]),
  };
}

// ─────────────────────────────────────────────
// PHONE VALIDATION
// ─────────────────────────────────────────────
function validatePhone(phone, countryCode) {
  if (!phone || phone.toString().trim() === "") {
    return { valid: false, reason: "Phone number is missing" };
  }

  const digitsOnly = phone.toString().replace(/\D/g, "");
  const rule = PHONE_RULES[countryCode?.toUpperCase()];

  // Unknown country — just check it has at least 7 digits (basic sanity check)
  if (!rule) {
    if (digitsOnly.length < 7) {
      return { valid: false, reason: `Phone "${phone}" looks too short (${digitsOnly.length} digits)` };
    }
    return { valid: true, reason: null };
  }

  // Allow with or without country code prefix
  // e.g. India: 10 digits OR 12 digits (91 + 10)
  if (
    digitsOnly.length !== rule.digits &&
    digitsOnly.length !== rule.digits + 2
  ) {
    return {
      valid: false,
      reason: `Invalid phone for ${rule.name} — expected ${rule.digits} digits, got ${digitsOnly.length}`,
    };
  }

  return { valid: true, reason: null };
}

// ─────────────────────────────────────────────
// DATE VALIDATION
// ─────────────────────────────────────────────
function validateDate(dateStr) {
  if (!dateStr || dateStr.toString().trim() === "") {
    return { valid: false, reason: "Date is missing" };
  }

  const str = dateStr.toString().trim();
  const matchesFormat = DATE_FORMATS.some((regex) => regex.test(str));

  if (!matchesFormat) {
    return {
      valid: false,
      reason: `Date "${str}" does not match accepted formats (YYYY-MM-DD, DD/MM/YYYY, etc.)`,
    };
  }

  // Check it's a real calendar date (e.g. 2025-13-45 would fail)
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) {
    return { valid: false, reason: `Date "${str}" is not a valid calendar date` };
  }

  return { valid: true, reason: null };
}

// ─────────────────────────────────────────────
// AMOUNT VALIDATION
// ─────────────────────────────────────────────
function validateAmount(amount) {
  if (amount === undefined || amount === null || amount.toString().trim() === "") {
    return { valid: false, reason: "Amount is missing" };
  }

  // Remove currency symbols if present e.g. "$500" → "500"
  const cleaned = amount.toString().replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);

  if (isNaN(num)) {
    return { valid: false, reason: `Amount "${amount}" is not a valid number` };
  }

  if (num < 0) {
    return { valid: false, reason: `Amount "${amount}" cannot be negative` };
  }

  return { valid: true, reason: null };
}

// ─────────────────────────────────────────────
// EMAIL VALIDATION
// Basic check — has @ and a dot after it
// ─────────────────────────────────────────────
function validateEmail(email) {
  if (!email || email.toString().trim() === "") {
    // Email is optional in most datasets — only warn, don't fail
    return { valid: true, reason: null };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.toString().trim())) {
    return { valid: false, reason: `Email "${email}" is not a valid format` };
  }

  return { valid: true, reason: null };
}

// ─────────────────────────────────────────────
// DUPLICATE ID DETECTION
// Tracks seen IDs across all rows
// ─────────────────────────────────────────────
function checkDuplicate(id, seenIds) {
  if (!id || id.toString().trim() === "") return null;

  const key = id.toString().trim();
  if (seenIds.has(key)) {
    return `Duplicate ID "${key}" found`;
  }

  seenIds.add(key);
  return null;
}

// ─────────────────────────────────────────────
// MAIN VALIDATION FUNCTION
// Smart: auto-detects columns, validates what exists
// Works with ANY CSV structure
// ─────────────────────────────────────────────
function validateRows(rows) {
  if (!rows || rows.length === 0) {
    return { cleanedRows: [], errorRows: [], summary: {}, detectedColumns: {} };
  }

  const cleanedRows = [];
  const errorRows = [];
  const seenIds = new Set(); // for duplicate detection

  // Step 1 — Auto detect which columns exist in this CSV
  const columns = Object.keys(rows[0]);
  const detected = detectColumns(columns);

  // Step 2 — Determine required fields dynamically
  // Only require fields that actually EXIST in the CSV
  // This way we never penalize a CSV for not having order_id
  // if it's a customer dataset
  const requiredFields = columns.filter(col => {
    const c = col.toLowerCase();
    // These are universally important if they exist
    return (
      c.includes("id") ||
      c.includes("order") ||
      c.includes("transaction") ||
      c.includes("customer")
    );
  }).slice(0, 3); // Take max 3 as required to avoid over-flagging

  rows.forEach((row, index) => {
    const rowErrors = [];
    const rowNum = index + 2;

    // 1. Required fields check — only for fields that exist in this CSV
    requiredFields.forEach(field => {
      if (!row[field] || row[field].toString().trim() === "") {
        rowErrors.push(`Missing required field: "${field}"`);
      }
    });

    // 2. Phone validation — only if phone column detected
    if (detected.phoneCol) {
      const phone = row[detected.phoneCol];
      const country = detected.countryCol ? row[detected.countryCol] : "IN";
      const result = validatePhone(phone, country);
      if (!result.valid) rowErrors.push(result.reason);
    }

    // 3. Date validation — only if date column detected
    if (detected.dateCol) {
      const result = validateDate(row[detected.dateCol]);
      if (!result.valid) rowErrors.push(result.reason);
    }

    // 4. Amount validation — only if amount column detected
    if (detected.amountCol) {
      const result = validateAmount(row[detected.amountCol]);
      if (!result.valid) rowErrors.push(result.reason);
    }

    // 5. Email validation — only if email column detected
    if (detected.emailCol) {
      const result = validateEmail(row[detected.emailCol]);
      if (!result.valid) rowErrors.push(result.reason);
    }

    // 6. Duplicate ID check — only if ID column detected
    if (detected.idCol) {
      const dupError = checkDuplicate(row[detected.idCol], seenIds);
      if (dupError) rowErrors.push(dupError);
    }

    // Categorize row
    if (rowErrors.length === 0) {
      cleanedRows.push(row);
    } else {
      errorRows.push({
        row_number: rowNum,
        ...row,
        validation_errors: rowErrors.join(" | "),
      });
    }
  });

  // Build summary
  const summary = {
    total_rows: rows.length,
    valid_rows: cleanedRows.length,
    invalid_rows: errorRows.length,
    pass_rate: rows.length > 0
      ? ((cleanedRows.length / rows.length) * 100).toFixed(1) + "%"
      : "0%",
  };

  return { cleanedRows, errorRows, summary, detectedColumns: detected };
}

// ─────────────────────────────────────────────
// CHUNK SPLITTER
// Splits large arrays into smaller chunks
// e.g. 2500 rows → [1000, 1000, 500]
// ─────────────────────────────────────────────
function splitIntoChunks(rows, chunkSize = 1000) {
  const chunks = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    chunks.push(rows.slice(i, i + chunkSize));
  }
  return chunks;
}

module.exports = { validateRows, splitIntoChunks, PHONE_RULES, detectColumns };
