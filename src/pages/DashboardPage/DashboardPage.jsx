import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Tile from "../../components/Tile/Tile.jsx";

/**
 * Assumption:
 * - "Total" metrics are cumulative sums across polls.
 * - "Most Recent" metrics are the latest API payload.
 */
function safeCtr(clicks, impressions) {
  if (!impressions || impressions <= 0) return 0;
  return (clicks / impressions) * 100;
}

export default function DashboardPage() {
  const { cid } = useParams();
  const [status, setStatus] = useState({ loading: true, error: "" });

  const [iteration, setIteration] = useState(0);

  const [totals, setTotals] = useState({
    impressions: 0,
    clicks: 0,
    users: 0,
  });

  const [recent, setRecent] = useState({
    impressions: 0,
    clicks: 0,
    users: 0,
  });

  const intervalRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    // Reset when cid changes
    setStatus({ loading: true, error: "" });
    setIteration(0);
    setTotals({ impressions: 0, clicks: 0, users: 0 });
    setRecent({ impressions: 0, clicks: 0, users: 0 });

    async function pullMetrics(number) {
      const res = await fetch(`/api/campaigns/${cid}?number=${number}`, { campaignId: cid });
      const data = await res.json()

      // MSW sample shape: { impressions, clicks, users }
      const impressions = Number(data.impressions ?? 0);
      const clicks = Number(data.clicks ?? 0);
      const users = Number(data.users ?? 0);

      if (!isMounted) return;

      setRecent({ impressions, clicks, users });
      setTotals((prev) => ({
        impressions: prev.impressions + impressions,
        clicks: prev.clicks + clicks,
        users: prev.users + users,
      }));
      setStatus({ loading: false, error: "" });
    }

    // initial pull number=0
    pullMetrics(0).catch((e) => {
      if (e.name !== "AbortError") setStatus({ loading: false, error: e.message });
    });

    // Poll every 5 seconds, incrementing number each time.
    intervalRef.current = setInterval(() => {
      setIteration((prev) => {
        const next = prev + 1;
        pullMetrics(next).catch((e) => {
          if (e.name !== "AbortError") setStatus({ loading: false, error: e.message });
        });
        return next;
      });
    }, 5000);

    return () => {
      isMounted = false;
      controller.abort();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [cid]);

  const totalCtr = useMemo(
    () => safeCtr(totals.clicks, totals.impressions),
    [totals.clicks, totals.impressions]
  );

  const recentCtr = useMemo(
    () => safeCtr(recent.clicks, recent.impressions),
    [recent.clicks, recent.impressions]
  );

  return (
    <section className="page">
      <div className="pageHeader rowBetween">
         <Link className="buttonLink" to="/campaigns">
          ← Back to Campaigns
        </Link>
        <div className="pageTitleContainer">
          <h1 className="pageTitle">Dashboard</h1>
          <p className="pageSubtitle">
            Campaign <span className="pill">#{cid}</span> • polling every 5 seconds
          </p>
        </div>
      </div>

      {status.loading && (
        <div className="card" role="status" aria-live="polite">
          Loading metrics…
        </div>
      )}

      {status.error && (
        <div className="card error" role="alert">
          {status.error}
        </div>
      )}

      {!status.error && (
        <div className="grid">
          <Tile title="Total Impressions" value={totals.impressions} />
          <Tile title="Total Clicks" value={totals.clicks} />
          <Tile title="CTR (Total)" value={`${totalCtr.toFixed(2)}%`} />
          <Tile title="Total Users" value={totals.users} />

          <Tile title="Current Number" value={iteration} hint="iteration / pull #" />

          <Tile title="Most Recent Impressions" value={recent.impressions} />
          <Tile title="Most Recent Clicks" value={recent.clicks} />
          <Tile title="Most Recent CTR" value={`${recentCtr.toFixed(2)}%`} />
          <Tile title="Most Recent Users" value={recent.users} />
        </div>
      )}
    </section>
  );
}
