# RK Health - AI Smart Patient Appointment & Medication Reminder System

## Run Locally

```bash
cd rk-health
npm install
npm run dev
```

Open http://localhost:5174

## Deployment

### Frontend (GitHub Pages)
```bash
npm run build
```
Push `dist/` folder to GitHub Pages branch.

### Backend (Google Apps Script)
1. Create a Google Sheet with tabs: `appointments`, `medications`, `records`, `summaries`
2. Open Apps Script editor, paste contents of `google-apps-script/Backend_GA.gs`
3. Replace `YOUR_GOOGLE_SHEET_ID`, `YOUR_TWILIO_SID`, `YOUR_TWILIO_TOKEN`, `YOUR_GROQ_API_KEY`
4. Deploy as Web App: "Execute as: Me", "Who has access: Anyone"
5. Set `VITE_API_BASE` in `.env` to the deployed URL

## Environment Variables

```env
VITE_API_BASE=https://script.google.com/macros/s/YOUR_DEPLOYED_SCRIPT_ID/exec
```
