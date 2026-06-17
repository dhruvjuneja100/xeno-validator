# Xeno Transaction Validator

A web platform for transaction data validation and processing.

## Features
- Phone number validation by country (India: 10 digits, Singapore: 8 digits, etc.)
- Date format validation (YYYY-MM-DD, DD/MM/YYYY, etc.)
- Data integrity checks (missing fields, negative amounts)
- Cleaned CSV download
- Auto-split large files into 1000-row chunks
- Error report download

## Tech Stack
- **Frontend:** React + Tailwind CSS + Vite (hosted on Vercel)
- **Backend:** Node.js + Express (hosted on Render)

## Local Development

### Backend
```bash
cd backend
npm install
node index.js
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Deployment
- Backend → Render
- Frontend → Vercel
