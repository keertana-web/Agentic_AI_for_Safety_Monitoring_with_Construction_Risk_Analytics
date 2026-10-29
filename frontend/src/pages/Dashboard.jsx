import { useEffect, useState } from "react";
import RecentInspections from "../components/RecentInspections";
import {
  ShieldAlert,
  BellRing,
  ArrowRight,
  RefreshCw,
  ClipboardCheck,
  Database,
  ScanSearch,
  ChartNoAxesCombined,
  CalendarClock,
} from "lucide-react";

import StatCard from "../components/StatCard";
import { RiskTrendChart, RiskDistributionChart } from "../components/RiskChart";
import HazardTable from "../components/HazardTable";
import AgentStatus from "../components/AgentStatus";

const API_URL = "http://127.0.0.1:8000";

export default function Dashboard() {
  const [inspections, setInspections] = useState([]);
  const [loadingInspections, setLoadingInspections] = useState(true);
  const [inspectionError, setInspectionError] = useState("");

  const [liveStats, setLiveStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  async function loadInspections() {
    setLoadingInspections(true);
    setInspectionError("");

    try {
      const response = await fetch(`${API_URL}/api/inspections?limit=10`);

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();
      setInspections(data.inspections ?? []);
    } catch (error) {
      setInspectionError(
        "Unable to load inspection history. Check that the backend is running."
      );
      console.error("Inspection history error:", error);
    } finally {
      setLoadingInspections(false);
    }
  }

  async function loadStatistics() {
    setLoadingStats(true);
    setStatsError("");

    try {
      const response = await fetch(`${API_URL}/api/statistics`);

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();
      setLiveStats(data);
    } catch (error) {
      setStatsError("Unable to load live statistics.");
      console.error("Dashboard statistics error:", error);
    } finally {
      setLoadingStats(false);
    }
  }

  useEffect(() => {
    loadInspections();
    loadStatistics();

    const intervalId = setInterval(() => {
      loadInspections();
      loadStatistics();
    }, 30000);

    return () => clearInterval(intervalId);
  }, []);

  const latestInspection = liveStats?.latest_inspection
    ? new Date(liveStats.latest_inspection).toLocaleString()
    : "No inspections yet";

  const liveStatistics = [
    {
      title: "Total Inspections",
      value: loadingStats ? "..." : liveStats?.total_inspections ?? "—",
      subtitle: "Saved inspection records",
      icon: Database,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Detections",
      value: loadingStats ? "..." : liveStats?.total_detections ?? "—",
      subtitle: "Objects detected in inspections",
      icon: ScanSearch,
      color: "bg-orange-100 text-orange-600",
    },

    {
      title: "PPE Violations",
      value: loadingStats ? "..." : liveStats?.total_ppe_violations ?? "—",
      subtitle: "Detected PPE violation instances",
      icon: ShieldAlert,
      color: "bg-red-100 text-red-600",
    },

    {
      title: "Avg. Detections",
      value: loadingStats
        ? "..."
        : liveStats?.average_detections_per_inspection?.toFixed(2) ?? "—",
      subtitle: "Detections per inspection",
      icon: ChartNoAxesCombined,
      color: "bg-purple-100 text-purple-600",
    },
    {
      title: "Latest Inspection",
      value: loadingStats ? "..." : latestInspection,
      subtitle: "Most recent saved inspection",
      icon: CalendarClock,
      color: "bg-green-100 text-green-600",
    },
  ];

  return (
    <div className="dashboard-content">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <div className="dashboard-eyebrow">
            <span className="dashboard-eyebrow-dot" />
            CONSTRUCTION SAFETY INTELLIGENCE
          </div>

          <h2>Dashboard Overview</h2>
          <p>
            Monitor construction risks and safety indicators across your site.
          </p>
        </div>

        <div className="dashboard-actions">
          <button
            type="button"
            className="dashboard-button dashboard-button-secondary"
            onClick={() =>
              document
                .getElementById("safety-alerts")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <BellRing size={17} />
            View Alerts
          </button>

          <button
            type="button"
            className="dashboard-button dashboard-button-primary"
            onClick={() => {
              window.location.href = "/hazard-detection";
            }}
          >
            <ShieldAlert size={17} />
            Detect Hazards
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>Safety at a glance</h3>
            <p>Live statistics from your inspection database.</p>
          </div>

          <button
            type="button"
            className="dashboard-button dashboard-button-secondary"
            onClick={loadStatistics}
            disabled={loadingStats}
          >
            <RefreshCw size={15} />
            {loadingStats ? "Loading..." : "Refresh statistics"}
          </button>
        </div>

        {statsError && (
          <p role="alert">
            {statsError} Make sure the backend is running and the
            /api/statistics endpoint is available.
          </p>
        )}

        <div className="dashboard-stat-grid">
          {liveStatistics.map((item) => (
            <StatCard
              key={item.title}
              title={item.title}
              value={item.value}
              subtitle={item.subtitle}
              icon={item.icon}
              color={item.color}
            />
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>PPE Violation Breakdown</h3>
            <p>
              Counts of detected PPE violation labels from saved inspections.
            </p>
          </div>
        </div>

        {loadingStats ? (
          <p>Loading PPE violation breakdown...</p>
        ) : statsError ? (
          <p role="alert">{statsError}</p>
        ) : (
          <div className="dashboard-stat-grid">
            {[
              {
                key: "no_helmet",
                title: "Missing Helmet",
              },
              {
                key: "no_goggle",
                title: "Missing Goggles",
              },
              {
                key: "no_gloves",
                title: "Missing Gloves",
              },
              {
                key: "no_boots",
                title: "Missing Boots",
              },
              {
                key: "no_vest",
                title: "Missing Vest",
              },
            ].map((item) => (
              <StatCard
                key={item.key}
                title={item.title}
                value={liveStats?.ppe_violation_breakdown?.[item.key] ?? 0}
                subtitle="Recorded violation labels"
                icon={ShieldAlert}
                color="bg-red-100 text-red-600"
              />
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>Risk intelligence</h3>
            <p>Understand recent risk patterns and severity distribution.</p>
          </div>
        </div>

        <div className="dashboard-chart-grid">
          <RiskTrendChart inspections={inspections} />
          <RiskDistributionChart inspections={inspections} />
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>Recent inspections</h3>
            <p>Latest PPE detection results saved to your database.</p>
          </div>

          <button
            type="button"
            className="dashboard-button dashboard-button-secondary"
            onClick={() => {
              loadInspections();
              loadStatistics();
            }}
            disabled={loadingInspections || loadingStats}
          >
            <RefreshCw size={15} />
            {loadingInspections || loadingStats ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loadingInspections ? (
          <p>Loading inspection history...</p>
        ) : inspectionError ? (
          <div role="alert">
            <p>{inspectionError}</p>
            <button
              type="button"
              className="dashboard-button dashboard-button-secondary"
              onClick={loadInspections}
            >
              Try again
            </button>
          </div>
        ) : inspections.length === 0 ? (
          <div className="dashboard-section-heading">
            <ClipboardCheck size={24} />
            <p>No inspections saved yet. Run PPE detection to add one.</p>
          </div>
        ) : (
          <div className="dashboard-chart-grid">
            {inspections.map((inspection) => (
              <article
                key={inspection.id}
                className="dashboard-section"
                style={{
                  border: "1px solid var(--border-color, #e5e7eb)",
                  borderRadius: "12px",
                  padding: "16px",
                  margin: 0,
                }}
              >
                <h4>Inspection #{inspection.id}</h4>

                <p>
                  <strong>Image:</strong> {inspection.image_filename}
                </p>

                <p>
                  <strong>Detections:</strong> {inspection.detection_count}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {new Date(inspection.created_at).toLocaleString()}
                </p>

                {inspection.detections?.length > 0 ? (
                  <ul>
                    {inspection.detections.map((detection, index) => (
                      <li key={`${inspection.id}-${index}`}>
                        {detection.class_name} —{" "}
                        {(detection.confidence * 100).toFixed(1)}% confidence
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No objects detected.</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="safety-alerts" className="dashboard-section">
        <HazardTable inspections={inspections} />
      </section>

      <section className="dashboard-section">
        <AgentStatus />
      </section>

      <footer className="dashboard-footer">
        <span>BuildSure AI</span>
        <span>Construction Risk Intelligence Platform</span>
        <span>Demo data · Not for operational safety decisions</span>
      </footer>
    </div>
  );
}
