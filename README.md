# 🤖 AI Resume Analyzer

An AI-powered Resume Analyzer that analyzes resumes and provides ATS scores, skills, missing keywords, strengths, weaknesses, and personalized suggestions.

## 🚀 Features

- User Signup & Login
- Secure Authentication
- PDF Resume Upload
- AI-powered Resume Analysis
- ATS Score
- Skills Detection
- Missing Keywords Detection
- Strengths & Weaknesses
- AI Suggestions
- Job Description Matching
- Resume Analysis History
- PDF Report Download
- MySQL Database

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- CSS

### Backend
- Node.js
- Express.js
- MySQL
- JWT Authentication

### AI
- AI-based Resume Analysis
- Job Description Matching

## 📁 Project Structure

```text
AI-Resume-Analyzer/
│
├── backend/
│   ├── server.js
│   ├── db.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── History.jsx
│   │   └── App.css
│   ├── database.sql
│   └── package.json
│
├── .gitignore
└── README.md
⚙️ Installation
1. Clone the repository
git clone https://github.com/Akanksha-0628/AI-Resume-Analyzer.git
cd AI-Resume-Analyzer
2. Install Backend
cd backend
npm install
3. Install Frontend
cd ../frontend
npm install
4. Setup MySQL

Create the database using:

frontend/database.sql
5. Configure Environment Variables

Create:

backend/.env

Add your local configuration.

.env is intentionally excluded from GitHub.

6. Run Backend
cd backend
node server.js
7. Run Frontend

Open another terminal:

cd frontend
npm run dev

Then open the localhost URL shown by Vite.

📊 Application Output

The application provides:

Login / Signup
Resume Upload
ATS Score Dashboard
Skills Found
Missing Keywords
Strengths
Weaknesses
AI Suggestions
Job Description Match
Analysis History
Downloadable PDF Report
🔐 Security

Sensitive environment variables and uploaded resumes are excluded from Git using .gitignore.

👩‍💻 Author

Akanksha Srivastava



### 2. Output/working proof


Tum **README me screenshots** bhi laga sakti ho. Ye project ko recruiter ko dikhane ke liye kaafi better banayega.


Screenshots lene hain:


1. **Login/Signup page**
2. **Resume upload page**
3. **ATS result dashboard**
4. **Job Description Match result**
5. **History page**
6. **PDF report**


Phir README me:


```md
## 📸 Screenshots


### Login
![Login](screenshots/login.png)


### Resume Analysis Dashboard
![Dashboard](screenshots/dashboard.png)


### Job Match
![Job Match](screenshots/job-match.png)


### Analysis History
![History](screenshots/history.png)
