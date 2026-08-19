import { useState } from "react";
import "./App.css";
import History from "./History";

const API_URL = "http://localhost:5000";

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("resumeAI_token")
  );

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("resumeAI_user");

    return savedUser
      ? JSON.parse(savedUser)
      : null;
  });

  const [authMode, setAuthMode] = useState("login");

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [page, setPage] = useState("dashboard");

  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [resumeText, setResumeText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [jobDescription, setJobDescription] = useState("");
  const [jobResult, setJobResult] = useState(null);
  const [jobLoading, setJobLoading] = useState(false);

  // =====================================================
  // AUTH FORM
  // =====================================================

  const handleAuthChange = (event) => {
    setAuthForm({
      ...authForm,
      [event.target.name]: event.target.value,
    });

    setAuthError("");
  };

  // =====================================================
  // SIGNUP / LOGIN
  // =====================================================

  const handleAuth = async (event) => {
    event.preventDefault();

    setAuthLoading(true);
    setAuthError("");

    try {
      const endpoint =
        authMode === "login"
          ? "/api/auth/login"
          : "/api/auth/signup";

      const body =
        authMode === "login"
          ? {
              email: authForm.email,
              password: authForm.password,
            }
          : authForm;

      const response = await fetch(
        `${API_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Something went wrong."
        );
      }

      // Signup successful
      if (authMode === "signup") {
        setAuthMode("login");

        setAuthForm({
          name: "",
          email: authForm.email,
          password: "",
        });

        alert(
          "Account created successfully! Please login."
        );

        return;
      }

      // Login successful
      localStorage.setItem(
        "resumeAI_token",
        data.token
      );

      localStorage.setItem(
        "resumeAI_user",
        JSON.stringify(data.user)
      );

      setToken(data.token);
      setUser(data.user);

      setAuthForm({
        name: "",
        email: "",
        password: "",
      });

    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = () => {
    localStorage.removeItem(
      "resumeAI_token"
    );

    localStorage.removeItem(
      "resumeAI_user"
    );

    setToken(null);
    setUser(null);

    setPage("dashboard");
    setResult(null);
    setFile(null);
    setJobResult(null);
  };

  // =====================================================
  // FILE SELECT
  // =====================================================

  const handleFileChange = (event) => {
    const selectedFile =
      event.target.files[0];

    if (!selectedFile) return;

    if (
      selectedFile.type !==
      "application/pdf"
    ) {
      setError(
        "Please select a PDF file."
      );

      setFile(null);

      return;
    }

    if (
      selectedFile.size >
      5 * 1024 * 1024
    ) {
      setError(
        "PDF must be smaller than 5MB."
      );

      setFile(null);

      return;
    }

    setFile(selectedFile);
    setResult(null);
    setJobResult(null);
    setError("");
  };

  // =====================================================
  // ANALYZE RESUME
  // =====================================================

  const handleAnalyze = async () => {
    if (!file) {
      setError(
        "Please upload your resume first."
      );

      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    const formData =
      new FormData();

    formData.append(
      "resume",
      file
    );

    try {
      const response =
        await fetch(
          `${API_URL}/api/upload`,
          {
            method: "POST",

            headers: {
              Authorization:
                `Bearer ${token}`,
            },

            body: formData,
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Analysis failed."
        );
      }

      setResult({
        ...data.analysis,
        analysisId:
          data.analysisId,
      });

      setResumeText(
        data.resumeText || ""
      );

      setPage("dashboard");

    } catch (error) {
      setError(
        error.message
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // DOWNLOAD REPORT
  // =====================================================

  const handleDownloadReport = async () => {
    if (!result?.analysisId) {
      setError(
        "Analysis ID not found."
      );

      return;
    }

    try {
      const response =
        await fetch(
          `${API_URL}/api/report/${result.analysisId}`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },
          }
        );

      if (!response.ok) {
        throw new Error(
          "Could not generate PDF report."
        );
      }

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        `ResumeAI-Report-${result.analysisId}.pdf`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

    } catch (error) {
      setError(
        error.message
      );
    }
  };

  // =====================================================
  // JOB MATCH
  // =====================================================

  const handleJobMatch = async () => {
    if (!resumeText) {
      setError(
        "Please analyze your resume first."
      );

      return;
    }

    if (
      !jobDescription.trim()
    ) {
      setError(
        "Please enter a job description."
      );

      return;
    }

    setJobLoading(true);
    setJobResult(null);
    setError("");

    try {
      const response =
        await fetch(
          `${API_URL}/api/job-match`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },

            body: JSON.stringify({
              resumeText,
              jobDescription,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Job matching failed."
        );
      }

      setJobResult(
        data.result
      );

    } catch (error) {
      setError(
        error.message
      );
    } finally {
      setJobLoading(false);
    }
  };

  // =====================================================
  // SCORE TEXT
  // =====================================================

  const getScoreText = (score) => {
    if (score >= 80)
      return "Excellent";

    if (score >= 70)
      return "Good";

    if (score >= 60)
      return "Average";

    return "Needs Improvement";
  };

  // =====================================================
  // LOGIN / SIGNUP PAGE
  // =====================================================

  if (!token) {
    return (
      <div className="auth-page">

        <div className="auth-card">

          <div className="auth-logo">
            🤖 ResumeAI
          </div>

          <h1>
            {authMode === "login"
              ? "Welcome Back"
              : "Create Account"}
          </h1>

          <p className="auth-subtitle">
            {authMode === "login"
              ? "Login to analyze and improve your resume."
              : "Create your free ResumeAI account."}
          </p>

          <form
            onSubmit={handleAuth}
          >

            {authMode === "signup" && (
              <input
                className="auth-input"
                type="text"
                name="name"
                placeholder="Full Name"
                value={authForm.name}
                onChange={
                  handleAuthChange
                }
                required
              />
            )}

            <input
              className="auth-input"
              type="email"
              name="email"
              placeholder="Email Address"
              value={authForm.email}
              onChange={
                handleAuthChange
              }
              required
            />

            <input
              className="auth-input"
              type="password"
              name="password"
              placeholder="Password"
              value={
                authForm.password
              }
              onChange={
                handleAuthChange
              }
              minLength={6}
              required
            />

            {authError && (
              <div className="auth-error">
                ❌ {authError}
              </div>
            )}

            <button
              className="auth-button"
              type="submit"
              disabled={
                authLoading
              }
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                ? "Login"
                : "Create Account"}
            </button>

          </form>

          <div className="auth-switch">

            {authMode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setAuthMode(
                  authMode === "login"
                    ? "signup"
                    : "login"
                );

                setAuthError("");
              }}
            >
              {authMode === "login"
                ? " Sign up"
                : " Login"}
            </button>

          </div>

        </div>

      </div>
    );
  }

  // =====================================================
  // MAIN APP
  // =====================================================

  return (
    <div className="app">

      {/* =================================================
          NAVBAR
      ================================================= */}

      <nav className="navbar">

        <div
          className="logo"
          onClick={() =>
            setPage("dashboard")
          }
        >
          🤖 ResumeAI
        </div>

        <div className="nav-user">

          <span>
            Hi, {user?.name}
          </span>

          <button
            className={
              page === "dashboard"
                ? "nav-button active"
                : "nav-button"
            }
            onClick={() =>
              setPage("dashboard")
            }
          >
            Dashboard
          </button>

          <button
            className={
              page === "history"
                ? "nav-button active"
                : "nav-button"
            }
            onClick={() =>
              setPage("history")
            }
          >
            History
          </button>

          <button
            className="logout-button"
            onClick={
              handleLogout
            }
          >
            Logout
          </button>

        </div>

      </nav>

      {/* =================================================
          HISTORY
      ================================================= */}

      {page === "history" ? (

        <History
          token={token}
        />

      ) : (

        <main className="main-container">

          {/* =================================================
              HERO
          ================================================= */}

          <section className="hero">

            <p className="badge">
              AI POWERED RESUME ANALYSIS
            </p>

            <h1>
              Build a Resume That
              <span>
                {" "}Gets Noticed.
              </span>
            </h1>

            <p className="hero-text">
              Analyze your resume with AI
              and get actionable ATS
              optimization suggestions.
            </p>

          </section>

          {/* =================================================
              UPLOAD
          ================================================= */}

          <section className="upload-section">

            <div className="upload-box">

              <div className="upload-icon">
                📄
              </div>

              <h2>
                Upload Your Resume
              </h2>

              <p>
                PDF files only • Maximum 5MB
              </p>

              <label className="file-button">

                Choose PDF

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={
                    handleFileChange
                  }
                />

              </label>

              {file && (
                <div className="selected-file">
                  📎 {file.name}
                </div>
              )}

              <button
                className="analyze-button"
                onClick={
                  handleAnalyze
                }
                disabled={loading}
              >
                {loading
                  ? "Analyzing with AI..."
                  : "Analyze Resume →"}
              </button>

            </div>

          </section>

          {/* ERROR */}

          {error && (
            <div className="error-box">
              ❌ {error}
            </div>
          )}

          {/* =================================================
              ATS RESULT
          ================================================= */}

          {result && (

            <section className="dashboard">

              <div className="dashboard-heading">

                <div>
                  <p className="small-title">
                    ANALYSIS COMPLETE
                  </p>

                  <h2>
                    Your Resume Analysis
                  </h2>
                </div>

                <div className="score-label">
                  {getScoreText(
                    result.atsScore
                  )}
                </div>

              </div>

              <div className="report-actions">

                <button
                  className="download-button"
                  onClick={
                    handleDownloadReport
                  }
                >
                  📥 Download PDF Report
                </button>

              </div>

              {/* STATS */}

              <div className="stats-grid">

                <div className="stat-card score-stat">

                  <p>ATS SCORE</p>

                  <div className="big-score">

                    {result.atsScore}

                    <small>
                      /100
                    </small>

                  </div>

                  <div className="score-bar">

                    <div
                      style={{
                        width:
                          `${result.atsScore}%`,
                      }}
                    />

                  </div>

                </div>

                <div className="stat-card">

                  <p>
                    SKILLS FOUND
                  </p>

                  <strong>
                    {
                      result.skills
                        ?.length || 0
                    }
                  </strong>

                  <span>
                    Technical skills
                  </span>

                </div>

                <div className="stat-card">

                  <p>
                    MISSING KEYWORDS
                  </p>

                  <strong>
                    {
                      result
                        .missingKeywords
                        ?.length || 0
                    }
                  </strong>

                  <span>
                    Improve your resume
                  </span>

                </div>

              </div>

              {/* SKILLS */}

              <div className="card">

                <div className="card-title">
                  <span>💻</span>
                  <h3>
                    Skills Found
                  </h3>
                </div>

                <div className="tags">

                  {result.skills?.map(
                    (skill, index) => (
                      <span
                        key={index}
                      >
                        {skill}
                      </span>
                    )
                  )}

                </div>

              </div>

              {/* KEYWORDS */}

              <div className="card">

                <div className="card-title">
                  <span>🔑</span>
                  <h3>
                    Missing Keywords
                  </h3>
                </div>

                <div className="keyword-grid">

                  {result
                    .missingKeywords
                    ?.map(
                      (
                        keyword,
                        index
                      ) => (
                        <div
                          key={index}
                        >
                          + {keyword}
                        </div>
                      )
                    )}

                </div>

              </div>

              {/* STRENGTHS / WEAKNESSES */}

              <div className="two-column">

                <div className="card">

                  <div className="card-title">
                    <span>✅</span>
                    <h3>
                      Strengths
                    </h3>
                  </div>

                  <ul>
                    {result.strengths?.map(
                      (
                        item,
                        index
                      ) => (
                        <li
                          key={index}
                        >
                          {item}
                        </li>
                      )
                    )}
                  </ul>

                </div>

                <div className="card">

                  <div className="card-title">
                    <span>⚠️</span>
                    <h3>
                      Weaknesses
                    </h3>
                  </div>

                  <ul>
                    {result.weaknesses?.map(
                      (
                        item,
                        index
                      ) => (
                        <li
                          key={index}
                        >
                          {item}
                        </li>
                      )
                    )}
                  </ul>

                </div>

              </div>

              {/* SUGGESTIONS */}

              <div className="card suggestion-card">

                <div className="card-title">
                  <span>💡</span>
                  <h3>
                    AI Suggestions
                  </h3>
                </div>

                <ul>
                  {result.suggestions?.map(
                    (
                      item,
                      index
                    ) => (
                      <li
                        key={index}
                      >
                        {item}
                      </li>
                    )
                  )}
                </ul>

              </div>

              {/* =================================================
                  JOB MATCHING
              ================================================= */}

              <div className="card job-match-card">

                <div className="card-title">
                  <span>🎯</span>

                  <div>
                    <h3>
                      Job Description Match
                    </h3>

                    <p className="card-subtitle">
                      Compare your resume
                      with a job description.
                    </p>
                  </div>
                </div>

                <textarea
                  className="job-textarea"
                  placeholder="Paste the job description here..."
                  value={
                    jobDescription
                  }
                  onChange={(event) =>
                    setJobDescription(
                      event.target.value
                    )
                  }
                />

                <button
                  className="match-button"
                  onClick={
                    handleJobMatch
                  }
                  disabled={
                    jobLoading
                  }
                >
                  {jobLoading
                    ? "Matching with AI..."
                    : "🎯 Match Resume with Job"}
                </button>

              </div>

              {/* JOB RESULT */}

              {jobResult && (

                <div className="job-result">

                  <div className="job-score-card">

                    <p>
                      JOB MATCH SCORE
                    </p>

                    <strong>
                      {jobResult.matchScore}
                    </strong>

                    <span>
                      /100
                    </span>

                  </div>

                  <div className="card">

                    <div className="card-title">
                      <span>✅</span>

                      <h3>
                        Matching Skills
                      </h3>
                    </div>

                    <div className="tags">

                      {jobResult
                        .matchingSkills
                        ?.map(
                          (
                            skill,
                            index
                          ) => (
                            <span
                              key={
                                index
                              }
                            >
                              {skill}
                            </span>
                          )
                        )}

                    </div>

                  </div>

                  <div className="card">

                    <div className="card-title">
                      <span>❌</span>

                      <h3>
                        Missing Skills
                      </h3>
                    </div>

                    <div className="keyword-grid">

                      {jobResult
                        .missingSkills
                        ?.map(
                          (
                            skill,
                            index
                          ) => (
                            <div
                              key={
                                index
                              }
                            >
                              {skill}
                            </div>
                          )
                        )}

                    </div>

                  </div>

                  <div className="two-column">

                    <div className="card">

                      <div className="card-title">
                        <span>🔑</span>

                        <h3>
                          Matching Keywords
                        </h3>
                      </div>

                      <ul>

                        {jobResult
                          .matchingKeywords
                          ?.map(
                            (
                              item,
                              index
                            ) => (
                              <li
                                key={
                                  index
                                }
                              >
                                {item}
                              </li>
                            )
                          )}

                      </ul>

                    </div>

                    <div className="card">

                      <div className="card-title">
                        <span>⚠️</span>

                        <h3>
                          Missing Keywords
                        </h3>
                      </div>

                      <ul>

                        {jobResult
                          .missingKeywords
                          ?.map(
                            (
                              item,
                              index
                            ) => (
                              <li
                                key={
                                  index
                                }
                              >
                                {item}
                              </li>
                            )
                          )}

                      </ul>

                    </div>

                  </div>

                  <div className="card">

                    <div className="card-title">
                      <span>💡</span>

                      <h3>
                        Recommendations
                      </h3>
                    </div>

                    <ul>

                      {jobResult
                        .recommendations
                        ?.map(
                          (
                            item,
                            index
                          ) => (
                            <li
                              key={
                                index
                              }
                            >
                              {item}
                            </li>
                          )
                        )}

                    </ul>

                  </div>

                </div>

              )}

            </section>

          )}

        </main>

      )}

    </div>
  );
}

export default App;