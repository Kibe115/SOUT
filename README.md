# Sachangwan Youths Association - Render Ready

This version is simplified for **direct Render deployment**.

## Features
- Member registration
- Events listing and posting
- Voting portal
- Admin login
- Candidate creation
- Vote results
- Members PDF export

## Admin Login
- Username: `admin`
- Password: `admin123`

## Deploy on Render
1. Extract the ZIP.
2. Upload **all files inside this folder** to a GitHub repository.
3. In Render, choose **New + > Web Service** or **Blueprint**.
4. Connect the GitHub repo.
5. Render settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Deploy.

## Important
- This version has **no separate client folder build step**.
- The frontend is already included inside `public/`.
- Data is stored in `data/database.json`.
- For real production persistence, switch to PostgreSQL later.
