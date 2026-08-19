import { useEffect, useState } from "react";

function History({ token }) {

  const [history, setHistory] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {

    const fetchHistory =
      async () => {

        try {

          const response =
            await fetch(
              "http://localhost:5000/api/history",
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          const data =
            await response.json();

          if (!response.ok) {
            throw new Error(
              data.message ||
                "Could not fetch history."
            );
          }

          setHistory(
            data.history || []
          );

        } catch (error) {

          console.error(
            "History error:",
            error
          );

        } finally {

          setLoading(false);

        }
      };

    fetchHistory();

  }, [token]);

  return (

    <div className="history-page">

      <div className="history-header">

        <h1>
          Analysis History
        </h1>

        <p>
          View your previously analyzed resumes
        </p>

      </div>

      {loading ? (

        <div className="history-message">
          Loading history...
        </div>

      ) : history.length === 0 ? (

        <div className="history-message">
          No analysis history found.
        </div>

      ) : (

        <div className="history-list">

          {history.map(
            (item) => (

              <div
                className="history-card"
                key={item.id}
              >

                <div className="history-info">

                  <h3>
                    📄 {item.resume_name}
                  </h3>

                  <p>
                    Analyzed on{" "}
                    {new Date(
                      item.created_at
                    ).toLocaleString()}
                  </p>

                </div>

                <div className="history-score">

                  <span>
                    ATS Score
                  </span>

                  <strong>
                    {item.ats_score}
                  </strong>

                  <small>
                    /100
                  </small>

                </div>

              </div>

            )
          )}

        </div>

      )}

    </div>
  );
}

export default History;