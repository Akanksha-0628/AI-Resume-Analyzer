const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { PDFParse } = require("pdf-parse");
const { GoogleGenAI } = require("@google/genai");

const db = require("./db");

require("dotenv").config();

const app = express();


// =====================================================
// GEMINI AI
// =====================================================

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());
app.use(express.json());


// =====================================================
// PDF UPLOAD
// =====================================================

const storage = multer.diskStorage({

  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },

  filename: function (req, file, cb) {

    const uniqueName =
      Date.now() + "-" + file.originalname;

    cb(null, uniqueName);
  },

});


const upload = multer({

  storage: storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: function (req, file, cb) {

    const extension =
      path.extname(file.originalname).toLowerCase();

    if (extension !== ".pdf") {

      return cb(
        new Error("Only PDF files are allowed")
      );

    }

    cb(null, true);
  },

});


// =====================================================
// AUTH MIDDLEWARE
// =====================================================

function authenticateToken(req, res, next) {

  const authHeader =
    req.headers.authorization;

  if (!authHeader) {

    return res.status(401).json({
      message: "Please login first.",
    });

  }

  const token =
    authHeader.split(" ")[1];

  if (!token) {

    return res.status(401).json({
      message: "Invalid authentication token.",
    });

  }

  try {

    const decoded =
      jwt.verify(
        token,
        process.env.JWT_SECRET
      );

    req.user = decoded;

    next();

  } catch (error) {

    return res.status(401).json({
      message: "Session expired. Please login again.",
    });

  }
}


// =====================================================
// TEST
// =====================================================

app.get("/", (req, res) => {

  res.json({
    message:
      "AI Resume Analyzer Backend is running!",
  });

});


// =====================================================
// SIGNUP
// =====================================================

app.post("/api/auth/signup", async (req, res) => {

  try {

    const {
      name,
      email,
      password,
    } = req.body;

    if (
      !name ||
      !email ||
      !password
    ) {

      return res.status(400).json({
        message:
          "Name, email and password are required.",
      });

    }

    if (password.length < 6) {

      return res.status(400).json({
        message:
          "Password must contain at least 6 characters.",
      });

    }

    // Check existing user

    const checkSql = `
      SELECT id
      FROM users
      WHERE email = ?
    `;

    db.query(
      checkSql,
      [email],
      async (error, results) => {

        if (error) {

          console.error(
            "Signup database error:",
            error
          );

          return res.status(500).json({
            message:
              "Could not create account.",
          });

        }

        if (results.length > 0) {

          return res.status(409).json({
            message:
              "An account with this email already exists.",
          });

        }

        // Hash password

        const hashedPassword =
          await bcrypt.hash(
            password,
            10
          );

        const insertSql = `
          INSERT INTO users
          (name, email, password)
          VALUES (?, ?, ?)
        `;

        db.query(
          insertSql,
          [
            name,
            email,
            hashedPassword,
          ],
          (insertError, result) => {

            if (insertError) {

              console.error(
                "User creation error:",
                insertError
              );

              return res.status(500).json({
                message:
                  "Could not create account.",
              });

            }

            res.status(201).json({

              message:
                "Account created successfully!",

              userId:
                result.insertId,

            });

          }
        );

      }
    );

  } catch (error) {

    console.error(
      "Signup error:",
      error
    );

    res.status(500).json({
      message:
        "Could not create account.",
    });

  }

});


// =====================================================
// LOGIN
// =====================================================

app.post("/api/auth/login", (req, res) => {

  const {
    email,
    password,
  } = req.body;

  if (!email || !password) {

    return res.status(400).json({
      message:
        "Email and password are required.",
    });

  }

  const sql = `
    SELECT
      id,
      name,
      email,
      password
    FROM users
    WHERE email = ?
  `;

  db.query(
    sql,
    [email],
    async (error, results) => {

      if (error) {

        console.error(
          "Login database error:",
          error
        );

        return res.status(500).json({
          message:
            "Could not login.",
        });

      }

      if (results.length === 0) {

        return res.status(401).json({
          message:
            "Invalid email or password.",
        });

      }

      const user =
        results[0];

      const passwordMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!passwordMatch) {

        return res.status(401).json({
          message:
            "Invalid email or password.",
        });

      }

      const token =
        jwt.sign(
          {
            id: user.id,
            name: user.name,
            email: user.email,
          },

          process.env.JWT_SECRET,

          {
            expiresIn: "7d",
          }
        );

      res.json({

        message:
          "Login successful!",

        token,

        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },

      });

    }
  );

});


// =====================================================
// UPLOAD + ATS ANALYSIS
// =====================================================

app.post(
  "/api/upload",
  authenticateToken,
  upload.single("resume"),
  async (req, res) => {

    try {

      if (!req.file) {

        return res.status(400).json({
          message:
            "Please upload a PDF resume",
        });

      }

      console.log(
        "PDF uploaded:",
        req.file.originalname
      );


      // Read PDF

      const pdfBuffer =
        fs.readFileSync(
          req.file.path
        );


      // Extract text

      const parser =
        new PDFParse({
          data: pdfBuffer,
        });

      const pdfData =
        await parser.getText();

      const resumeText =
        pdfData.text;

      await parser.destroy();


      if (!resumeText.trim()) {

        return res.status(400).json({
          message:
            "Could not extract text from this PDF.",
        });

      }


      console.log(
        "Resume text extracted successfully!"
      );


      // Gemini

      const prompt = `
You are an expert ATS resume analyzer and technical recruiter.

Analyze the following resume for ATS compatibility.

Give an ATS score from 0 to 100.

Evaluate:
1. ATS compatibility
2. Technical skills
3. Keywords
4. Resume strengths
5. Resume weaknesses
6. Missing keywords
7. Actionable improvement suggestions

Important:
- Do NOT invent experience.
- Do NOT assume skills that are not mentioned.
- Keep feedback practical for students/freshers.
- Return ONLY valid JSON.

RESUME:

${resumeText.substring(0, 30000)}
`;


      const response =
        await ai.models.generateContent({

          model:
            "gemini-3.6-flash",

          contents:
            prompt,

          config: {

            responseMimeType:
              "application/json",

            responseSchema: {

              type: "object",

              properties: {

                atsScore: {
                  type: "integer",
                },

                skills: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                missingKeywords: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                strengths: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                weaknesses: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                suggestions: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

              },

              required: [
                "atsScore",
                "skills",
                "missingKeywords",
                "strengths",
                "weaknesses",
                "suggestions",
              ],

            },

          },

        });


      const analysis =
        JSON.parse(
          response.text
        );


      // Save user_id

      const sql = `
        INSERT INTO resume_analyses
        (
          user_id,
          resume_name,
          ats_score,
          skills,
          missing_keywords,
          strengths,
          weaknesses,
          suggestions
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;


      const values = [

        req.user.id,

        req.file.originalname,

        analysis.atsScore,

        JSON.stringify(
          analysis.skills
        ),

        JSON.stringify(
          analysis.missingKeywords
        ),

        JSON.stringify(
          analysis.strengths
        ),

        JSON.stringify(
          analysis.weaknesses
        ),

        JSON.stringify(
          analysis.suggestions
        ),

      ];


      db.query(
        sql,
        values,
        (dbError, result) => {

          if (dbError) {

            console.error(
              "MySQL save error:",
              dbError
            );

            return res.status(500).json({
              message:
                "Analysis completed but could not be saved.",
            });

          }


          console.log(
            "Analysis saved to MySQL!"
          );


          res.json({

            message:
              "Resume analyzed successfully!",

            analysisId:
              result.insertId,

            fileName:
              req.file.originalname,

            resumeText,

            analysis,

          });

        }
      );

    } catch (error) {

      console.error(
        "Resume analysis error:",
        error
      );

      res.status(500).json({

        message:
          "Could not analyze the resume.",

        error:
          error.message,

      });

    }

  }
);


// =====================================================
// USER HISTORY
// =====================================================

app.get(
  "/api/history",
  authenticateToken,
  (req, res) => {

    const sql = `
      SELECT
        id,
        resume_name,
        ats_score,
        created_at
      FROM resume_analyses
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;

    db.query(
      sql,
      [req.user.id],
      (error, results) => {

        if (error) {

          console.error(
            "History error:",
            error
          );

          return res.status(500).json({
            message:
              "Could not fetch history.",
          });

        }

        res.json({
          history: results,
        });

      }
    );

  }
);


// =====================================================
// JOB DESCRIPTION MATCHING
// =====================================================

app.post(
  "/api/job-match",
  authenticateToken,
  async (req, res) => {

    try {

      const {
        resumeText,
        jobDescription,
      } = req.body;


      if (
        !resumeText ||
        !jobDescription
      ) {

        return res.status(400).json({
          message:
            "Resume text and job description are required.",
        });

      }


      const prompt = `
You are an expert technical recruiter.

Compare the resume with the job description.

Give a realistic match score from 0 to 100.

Evaluate:
1. Matching skills
2. Missing skills
3. Matching keywords
4. Missing keywords
5. Strengths
6. Recommendations

Do NOT invent skills or experience.

Return ONLY valid JSON.

RESUME:

${resumeText.substring(0, 25000)}

JOB DESCRIPTION:

${jobDescription.substring(0, 15000)}
`;


      const response =
        await ai.models.generateContent({

          model:
            "gemini-3.6-flash",

          contents:
            prompt,

          config: {

            responseMimeType:
              "application/json",

            responseSchema: {

              type: "object",

              properties: {

                matchScore: {
                  type: "integer",
                },

                matchingSkills: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                missingSkills: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                matchingKeywords: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                missingKeywords: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                strengths: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                recommendations: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

              },

              required: [
                "matchScore",
                "matchingSkills",
                "missingSkills",
                "matchingKeywords",
                "missingKeywords",
                "strengths",
                "recommendations",
              ],

            },

          },

        });


      const result =
        JSON.parse(
          response.text
        );


      res.json({
        message:
          "Job description matched successfully!",

        result,

      });

    } catch (error) {

      console.error(
        "Job matching error:",
        error
      );

      res.status(500).json({

        message:
          "Could not match job description.",

        error:
          error.message,

      });

    }

  }
);


// =====================================================
// PDF REPORT
// =====================================================

app.get(
  "/api/report/:id",
  authenticateToken,
  (req, res) => {

    const sql = `
      SELECT *
      FROM resume_analyses
      WHERE id = ?
      AND user_id = ?
    `;

    db.query(
      sql,
      [
        req.params.id,
        req.user.id,
      ],

      (error, results) => {

        if (error) {

          return res.status(500).json({
            message:
              "Could not create report.",
          });

        }


        if (
          results.length === 0
        ) {

          return res.status(404).json({
            message:
              "Analysis not found.",
          });

        }


        const data =
          results[0];


        const doc =
          new PDFDocument({
            margin: 50,
          });


        res.setHeader(
          "Content-Type",
          "application/pdf"
        );

        res.setHeader(
          "Content-Disposition",
          `attachment; filename="ResumeAI-Report-${data.id}.pdf"`
        );


        doc.pipe(res);


        doc
          .fontSize(28)
          .text(
            "ResumeAI",
            {
              align: "center",
            }
          );


        doc
          .moveDown(0.5)
          .fontSize(13)
          .text(
            "AI-Powered Resume Analysis Report",
            {
              align: "center",
            }
          );


        doc.moveDown(2);


        doc
          .fontSize(18)
          .text(
            "Resume Information"
          );


        doc.moveDown(0.7);


        doc
          .fontSize(11)
          .text(
            `Resume Name: ${data.resume_name}`
          );


        doc.text(
          `Analysis ID: ${data.id}`
        );


        doc.text(
          `Analyzed On: ${new Date(
            data.created_at
          ).toLocaleString()}`
        );


        doc.moveDown(2);


        doc
          .fontSize(20)
          .text(
            "ATS Score"
          );


        doc
          .moveDown(0.5)
          .fontSize(34)
          .text(
            `${data.ats_score}/100`
          );


        const addSection =
          (title, jsonData) => {

            doc
              .moveDown(1)
              .fontSize(18)
              .text(title);

            doc.moveDown(0.5);


            let items = [];

            try {

              items =
                JSON.parse(
                  jsonData || "[]"
                );

            } catch {

              items = [];

            }


            items.forEach(
              (item) => {

                doc
                  .fontSize(11)
                  .text(
                    `• ${item}`,
                    {
                      indent: 10,
                    }
                  );

                doc.moveDown(
                  0.3
                );

              }
            );

          };


        addSection(
          "Skills Found",
          data.skills
        );

        addSection(
          "Missing Keywords",
          data.missing_keywords
        );

        addSection(
          "Strengths",
          data.strengths
        );

        addSection(
          "Weaknesses",
          data.weaknesses
        );

        addSection(
          "AI Suggestions",
          data.suggestions
        );


        doc
          .moveDown(1)
          .fontSize(9)
          .text(
            "Generated by ResumeAI",
            {
              align: "center",
            }
          );


        doc.end();

      }

    );

  }
);


// =====================================================
// START SERVER
// =====================================================

const PORT = 5000;

app.listen(
  PORT,
  () => {

    console.log(
      `Server running on http://localhost:${PORT}`
    );

  }
);