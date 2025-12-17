import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./campaignListPage.css";

export default function CampaignListPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });

  useEffect(() => {
    setStatus({ loading: true, error: "" });

      fetch('/api/campaigns')
      .then(res => res.json())
      .then((data) => {
        setCampaigns(Array.isArray(data) ? data : []);
        setStatus({ loading: false, error: "" });
      })
      .catch((e) => {
        if (e.name !== "AbortError") {
          setStatus({ loading: false, error: e.message || "Unknown error" });
        }
      });
  }, []);

  const rows = useMemo(() => campaigns, [campaigns]);

  return (
    <section className="page">
      <div className="pageHeader pageHeaderCentered">
        <h1 className="pageTitle">Campaigns</h1>
      </div>

      {status.loading && (
        <div className="card" role="status" aria-live="polite">
          Loading campaigns…
        </div>
      )}

      {status.error && (
        <div className="card error" role="alert">
          {status.error}
        </div>
      )}

      {!status.loading && !status.error && (
        <div className="card">
          <div className="tableWrap">
            <table className="table" aria-label="Campaign list">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th className="hideSm">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link className="link" to={`/dashboard/${c.id}`}>
                        {c.id}
                      </Link>
                    </td>
                    <td>
                      <Link className="link" to={`/dashboard/${c.id}`}>
                        {c.name}
                      </Link>
                    </td>
                    <td className="hideSm">
                      <Link className="buttonLink" to={`/dashboard/${c.id}`}>
                        View Dashboard →
                      </Link>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="emptyCell">
                      No campaigns returned by API.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
