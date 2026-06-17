# Xeno Transaction Validator

A web-based platform for transaction data validation and processing, built as part of the Xeno Implementation Internship Assignment.

## 🌐 Live Links
- **Frontend:** https://xeno-validator-orcin.vercel.app
- **Backend API:** https://xeno-validator-yoi2.onrender.com

## 🎯 What It Does
Upload any CSV file containing transaction data — the platform automatically validates every row and gives you:
- ✅ A cleaned CSV with only valid rows
- ❌ An error report CSV with invalid rows and exact reasons
- 📊 A summary dashboard with pass rate, total rows, valid/invalid counts
- 🔪 Auto-split into 1000-row chunks if file is large

## ✅ Validations Performed
- **Phone numbers** — country-specific rules (India: 10 digits, Singapore: 8 digits, US/UK: 10 digits, Australia: 9 digits, UAE: 9 digits)
- **Date formats** — accepts YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, YYYY/MM/DD, DD.MM.YYYY
- **Amount** — must be a positive number, currency symbols auto-stripped
- **Email** — standard format check
- **Required fields** — auto-detected from CSV structure
- **Duplicate IDs** — flags duplicate order/customer/transaction IDs

## 🧠 Smart Column Detection
The validator auto-detects columns from ANY CSV — no hardcoded column names. It maps your CSV columns to validation rules automatically:

| Your CSV column | Detected as |
|----------------|-------------|
| `phone_number`, `mobile`, `telephone` | Phone |
| `order_date`, `signup_date`, `created_at` | Date |
| `amount`, `total`, `price` | Amount |
| `email`, `email_address` | Email |
| `order_id`, `customer_id`, `transaction_id` | ID |

## 🛠️ Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| File Upload | Multer |
| CSV Processing | csv-parser + fast-csv |
| Hosting (Frontend) | Vercel |
| Hosting (Backend) | Render |

## 📁 Project Structure
```
xeno-validator/
├── backend/
│   ├── index.js        → Express server (3 routes: /health, /validate, /download)
│   ├── validator.js    → All validation logic with auto column detection
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx       → Main layout + state control
│   │   ├── Uploader.jsx  → Drag and drop CSV upload
│   │   ├── Results.jsx   → Summary cards + error table + downloads
│   │   └── index.css     → Tailwind CSS
│   └── package.json
└── README.md
```

## 🚀 Local Development

### Backend
```bash
cd backend
npm install
node index.js
# Running on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Running on http://localhost:5173
```

### Environment Variables
Create `frontend/.env`:
```
VITE_API_URL=http://localhost:5000
```

## 📋 Sample CSV Format
```csv
order_id,product_id,payment_mode,phone,country_code,order_date,amount
ORD001,P101,UPI,9876543210,IN,2025-04-16,500.00
ORD002,P102,Card,87654321,SG,2025-04-15,1200.50
```

## 👤 Author
**Dhruv Juneja**
