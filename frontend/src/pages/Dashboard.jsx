import { useEffect, useMemo, useState } from "react";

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
  ShieldCheck,
  FileText,
  Activity,
  HardHat,
  Eye,
  Footprints,
  Hand,
  Glasses,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building2,
  FileCheck,
  ChevronRight,
  Zap,
  LayoutDashboard,
} from "lucide-react";

import { apiFetch } from "../services/api";

import { RiskTrendChart, RiskDistributionChart } from "../components/RiskChart";
import HazardTable from "../components/HazardTable";
import AgentStatus from "../components/AgentStatus";

const API_REFRESH_INTERVAL = 30000;

function getArray(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString();
}

function getSeverityClass(severity) {
  const value = String(severity || "").toLowerCase();

  if (value.includes("high") || value.includes("critical")) {
    return "bg-red-100 text-red-700";
  }

  if (value.includes("moderate") || value.includes("medium")) {
    return "bg-amber-100 text-amber-700";
  }

  if (value.includes("low")) {
    return "bg-green-100 text-green-700";
  }

  return "bg-gray-100 text-gray-700";
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  loading,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">{title}</p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {loading ? "..." : value ?? "—"}
          </h3>

          <p className="mt-2 text-xs text-gray-500">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </button>
  );
}

function SectionHeading({ title, description, action, onAction }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>

      {action && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
        >
          {action}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}

function QuickAction({ icon: Icon, title, description, href, color }) {
  return (
    <button
      type="button"
      onClick={() => {
        window.location.href = href;
      }}
      className="group flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm"
    >
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={21} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gray-900">{title}</p>
        <p className="mt-1 text-xs text-gray-500">{description}</p>
      </div>

      <ChevronRight
        size={18}
        className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
      />
    </button>
  );
}

export default function Dashboard() {
  const [inspections, setInspections] = useState([]);
  const [liveStats, setLiveStats] = useState(null);
  const [insuranceAssessments, setInsuranceAssessments] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [loadingInspections, setLoadingInspections] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingInsurance, setLoadingInsurance] = useState(true);

  const [inspectionError, setInspectionError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [insuranceError, setInsuranceError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // --------------------------------------------------
  // Load inspections
  // --------------------------------------------------

  async function loadInspections() {
    setLoadingInspections(true);
    setInspectionError("");

    try {
      const response = await apiFetch("/api/inspections?limit=10");

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();

      setInspections(getArray(data, ["inspections", "data"]));
    } catch (error) {
      console.error("Inspection loading error:", error);

      setInspectionError("Unable to load recent inspections.");
    } finally {
      setLoadingInspections(false);
    }
  }

  // --------------------------------------------------
  // Load statistics
  // --------------------------------------------------

  async function loadStatistics() {
    setLoadingStats(true);
    setStatsError("");

    try {
      const response = await apiFetch("/api/statistics");

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();

      setLiveStats(data);
    } catch (error) {
      console.error("Statistics loading error:", error);

      setStatsError("Unable to load dashboard statistics.");
    } finally {
      setLoadingStats(false);
    }
  }

  // --------------------------------------------------
  // Load insurance assessments
  // --------------------------------------------------

  async function loadInsuranceAssessments() {
    setLoadingInsurance(true);
    setInsuranceError("");

    try {
      const response = await apiFetch("/api/insurance-assessments?limit=100");

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();

      setInsuranceAssessments(
        getArray(data, ["insurance_assessments", "assessments", "data"])
      );
    } catch (error) {
      console.error("Insurance assessments loading error:", error);

      setInsuranceError(
        "Insurance assessment information is currently unavailable."
      );
    } finally {
      setLoadingInsurance(false);
    }
  }

  // --------------------------------------------------
  // Load safety alerts
  // --------------------------------------------------

  async function loadAlerts() {
    try {
      const response = await apiFetch("/api/safety-alerts?limit=100");

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();

      setAlerts(getArray(data, ["alerts", "safety_alerts", "data"]));
    } catch (error) {
      console.error("Safety alerts loading error:", error);
    }
  }

  // --------------------------------------------------
  // Refresh all dashboard data
  // --------------------------------------------------

  async function refreshDashboard() {
    setRefreshing(true);

    await Promise.allSettled([
      loadInspections(),
      loadStatistics(),
      loadInsuranceAssessments(),
      loadAlerts(),
    ]);

    setLastUpdated(new Date());
    setRefreshing(false);
  }

  useEffect(() => {
    refreshDashboard();

    const intervalId = setInterval(() => {
      refreshDashboard();
    }, API_REFRESH_INTERVAL);

    return () => clearInterval(intervalId);
  }, []);

  // --------------------------------------------------
  // Calculate dashboard metrics
  // --------------------------------------------------

  const metrics = useMemo(() => {
    const totalInspections = Number(
      liveStats?.total_inspections ?? inspections.length
    );

    const totalDetections = Number(liveStats?.total_detections ?? 0);

    const totalViolations = Number(liveStats?.total_ppe_violations ?? 0);

    const totalAssessments = insuranceAssessments.length;

    const highRiskAssessments = insuranceAssessments.filter((item) => {
      const severity = String(item.severity || "").toLowerCase();

      return severity.includes("high") || severity.includes("critical");
    }).length;

    const pendingAlerts = alerts.filter((item) => {
      const status = String(item.status || "").toLowerCase();

      return (
        status === "open" ||
        status === "pending" ||
        status === "unresolved" ||
        status === "active"
      );
    }).length;

    return {
      totalInspections,
      totalDetections,
      totalViolations,
      totalAssessments,
      highRiskAssessments,
      pendingAlerts,
    };
  }, [liveStats, inspections, insuranceAssessments, alerts]);

  // --------------------------------------------------
  // PPE violation breakdown
  // --------------------------------------------------

  const ppeItems = [
    {
      key: "no_helmet",
      title: "Missing Helmet",
      icon: HardHat,
    },
    {
      key: "no_goggle",
      title: "Missing Goggles",
      icon: Glasses,
    },
    {
      key: "no_gloves",
      title: "Missing Gloves",
      icon: Hand,
    },
    {
      key: "no_boots",
      title: "Missing Boots",
      icon: Footprints,
    },
    {
      key: "no_vest",
      title: "Missing Vest",
      icon: ShieldAlert,
    },
  ];

  // --------------------------------------------------
  // Latest records
  // --------------------------------------------------

  const recentAssessments = useMemo(() => {
    return [...insuranceAssessments]
      .sort((a, b) => {
        return (
          new Date(b.created_at || b.assessment_date || 0) -
          new Date(a.created_at || a.assessment_date || 0)
        );
      })
      .slice(0, 5);
  }, [insuranceAssessments]);

  const latestInspection = liveStats?.latest_inspection
    ? formatDate(liveStats.latest_inspection)
    : inspections.length > 0
    ? formatDate(inspections[0].created_at)
    : "No inspections yet";

  const latestAssessment = recentAssessments[0];

  // --------------------------------------------------
  // Navigation
  // --------------------------------------------------

  const navigate = (path) => {
    window.location.href = path;
  };

  // --------------------------------------------------
  // Dashboard UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-8 bg-slate-50 p-3 sm:p-5 lg:p-7">
      {/* ==========================================
          WELCOME / HERO SECTION
      ========================================== */}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 p-6 text-white shadow-xl sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wider text-blue-100">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              CONSTRUCTION SAFETY INTELLIGENCE
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              BuildSure AI
            </h1>

            <h2 className="mt-2 text-xl font-semibold text-blue-100 sm:text-2xl">
              Site Command Centre
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
              One unified workspace for construction inspections, PPE
              monitoring, risk analytics, regulatory compliance and insurance
              intelligence.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/hazard-detection")}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                <ScanSearch size={18} />
                Start Detection
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => navigate("/insurance")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <FileCheck size={18} />
                Insurance Intelligence
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
              <Database size={21} className="text-blue-200" />
              <p className="mt-3 text-2xl font-bold">
                {loadingStats ? "..." : metrics.totalInspections}
              </p>
              <p className="mt-1 text-xs text-blue-100/80">
                Inspections recorded
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
              <ShieldAlert size={21} className="text-orange-200" />
              <p className="mt-3 text-2xl font-bold">
                {loadingStats ? "..." : metrics.totalViolations}
              </p>
              <p className="mt-1 text-xs text-blue-100/80">PPE violations</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
              <FileCheck size={21} className="text-green-200" />
              <p className="mt-3 text-2xl font-bold">
                {loadingInsurance ? "..." : metrics.totalAssessments}
              </p>
              <p className="mt-1 text-xs text-blue-100/80">
                Insurance assessments
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
              <BellRing size={21} className="text-amber-200" />
              <p className="mt-3 text-2xl font-bold">{metrics.pendingAlerts}</p>
              <p className="mt-1 text-xs text-blue-100/80">Pending alerts</p>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          DASHBOARD HEADER
      ========================================== */}

      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LayoutDashboard size={21} className="text-blue-700" />
            <h2 className="text-xl font-bold text-gray-900">
              Overview Dashboard
            </h2>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Your construction site's safety performance at a glance.
          </p>

          {lastUpdated && (
            <p className="mt-2 text-xs text-gray-400">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={refreshDashboard}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh dashboard"}
        </button>
      </section>

      {statsError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {statsError} Check that the backend is running.
        </div>
      )}

      {/* ==========================================
          MAIN KPI CARDS
      ========================================== */}

      <section>
        <SectionHeading
          title="Safety performance"
          description="Key metrics from your saved inspection and insurance records."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total Inspections"
            value={metrics.totalInspections}
            subtitle="Saved inspection records"
            icon={ClipboardCheck}
            color="bg-blue-100 text-blue-700"
            loading={loadingStats}
            onClick={() => navigate("/site-monitoring")}
          />

          <MetricCard
            title="Total Detections"
            value={metrics.totalDetections}
            subtitle="Objects identified by the model"
            icon={ScanSearch}
            color="bg-purple-100 text-purple-700"
            loading={loadingStats}
            onClick={() => navigate("/hazard-detection")}
          />

          <MetricCard
            title="PPE Violations"
            value={metrics.totalViolations}
            subtitle="Recorded PPE violation labels"
            icon={ShieldAlert}
            color="bg-red-100 text-red-700"
            loading={loadingStats}
            onClick={() => navigate("/compliance")}
          />

          <MetricCard
            title="Insurance Assessments"
            value={metrics.totalAssessments}
            subtitle="Saved insurance assessments"
            icon={FileCheck}
            color="bg-green-100 text-green-700"
            loading={loadingInsurance}
            onClick={() => navigate("/insurance")}
          />
        </div>
      </section>

      {/* ==========================================
          RISK ANALYTICS
      ========================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          title="Risk Intelligence"
          description="Understand inspection risk patterns and recorded severity distribution."
          action="Open Risk Analytics"
          onAction={() => navigate("/risk-analytics")}
        />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-gray-100 bg-gray-50/70 p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp size={18} className="text-blue-700" />
              <h4 className="font-semibold text-gray-800">
                Inspection Risk Trend
              </h4>
            </div>

            <RiskTrendChart inspections={inspections} />
          </div>

          <div className="min-w-0 rounded-xl border border-gray-100 bg-gray-50/70 p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2">
              <ChartNoAxesCombined size={18} className="text-purple-700" />
              <h4 className="font-semibold text-gray-800">Risk Distribution</h4>
            </div>

            <RiskDistributionChart inspections={inspections} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-800">
          <Activity size={16} />
          Charts are based on the inspection records currently returned by the
          backend.
        </div>
      </section>

      {/* ==========================================
          COMPLIANCE OVERVIEW
      ========================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          title="PPE & Compliance Monitoring"
          description="A breakdown of supported PPE violation labels recorded during inspections."
          action="Open Compliance"
          onAction={() => navigate("/compliance")}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {ppeItems.map((item) => {
            const Icon = item.icon;

            const count = liveStats?.ppe_violation_breakdown?.[item.key] ?? 0;

            return (
              <div
                key={item.key}
                className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition hover:border-red-200 hover:bg-red-50/40"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-red-100 p-2.5 text-red-700">
                    <Icon size={20} />
                  </div>

                  <span className="text-2xl font-bold text-gray-900">
                    {loadingStats ? "..." : count}
                  </span>
                </div>

                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                  {item.title}
                </h4>

                <p className="mt-1 text-xs text-gray-500">
                  Recorded violation labels
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4">
            <AlertTriangle
              size={21}
              className="mt-0.5 shrink-0 text-amber-600"
            />

            <div>
              <h4 className="text-sm font-semibold text-amber-900">
                Compliance review
              </h4>

              <p className="mt-1 text-xs leading-5 text-amber-800">
                Review recorded PPE violations and complete the policy checklist
                and regulatory checks in the Compliance module.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4">
            <ShieldCheck size={21} className="mt-0.5 shrink-0 text-blue-700" />

            <div>
              <h4 className="text-sm font-semibold text-blue-900">
                Compliance verification
              </h4>

              <p className="mt-1 text-xs leading-5 text-blue-800">
                Model detections are indicators for human review. They do not
                independently establish regulatory compliance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          INSURANCE INTELLIGENCE
      ========================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          title="Insurance Intelligence"
          description="A consolidated view of your saved preliminary insurance risk assessments."
          action="Open Insurance"
          onAction={() => navigate("/insurance")}
        />

        {insuranceError && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            {insuranceError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Total Assessments
                </p>

                <h3 className="mt-2 text-3xl font-bold text-gray-900">
                  {loadingInsurance ? "..." : metrics.totalAssessments}
                </h3>
              </div>

              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <FileText size={24} />
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Saved preliminary insurance assessments.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-red-50 to-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  High / Critical Severity
                </p>

                <h3 className="mt-2 text-3xl font-bold text-gray-900">
                  {loadingInsurance ? "..." : metrics.highRiskAssessments}
                </h3>
              </div>

              <div className="rounded-xl bg-red-100 p-3 text-red-700">
                <ShieldAlert size={24} />
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Assessments labelled High or Critical.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-green-50 to-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Latest Assessment
                </p>

                <h3 className="mt-2 text-lg font-bold text-gray-900">
                  {loadingInsurance
                    ? "Loading..."
                    : latestAssessment
                    ? `#${latestAssessment.id}`
                    : "No records"}
                </h3>
              </div>

              <div className="rounded-xl bg-green-100 p-3 text-green-700">
                <CalendarClock size={24} />
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              {latestAssessment
                ? formatDate(
                    latestAssessment.created_at ||
                      latestAssessment.assessment_date
                  )
                : "Generate an assessment to get started."}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-semibold text-gray-900">
              Recent Insurance Assessments
            </h4>

            <button
              type="button"
              onClick={() => navigate("/insurance")}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View all
            </button>
          </div>

          {loadingInsurance ? (
            <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
              Loading insurance assessments...
            </p>
          ) : recentAssessments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
              <FileCheck size={30} className="mx-auto text-gray-400" />

              <p className="mt-3 font-semibold text-gray-700">
                No insurance assessments found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Generate an insurance assessment to see its details here.
              </p>

              <button
                type="button"
                onClick={() => navigate("/insurance")}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Generate Assessment
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Assessment</th>
                    <th className="px-4 py-3 font-semibold">Inspection</th>
                    <th className="px-4 py-3 font-semibold">Severity</th>
                    <th className="px-4 py-3 font-semibold">Risk Score</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {recentAssessments.map((assessment) => (
                    <tr
                      key={assessment.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-800">
                        #{assessment.id}
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {assessment.inspection_id
                          ? `#${assessment.inspection_id}`
                          : "—"}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getSeverityClass(
                            assessment.severity
                          )}`}
                        >
                          {assessment.severity || "Not specified"}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-semibold text-gray-800">
                        {assessment.risk_score ?? "—"}
                      </td>

                      <td className="px-4 py-3 text-xs text-gray-500">
                        {formatDate(
                          assessment.created_at || assessment.assessment_date
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* ==========================================
          QUICK ACTIONS
      ========================================== */}

      <section>
        <SectionHeading
          title="Quick Actions"
          description="Access the main BuildSure AI modules directly from your overview."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <QuickAction
            icon={ScanSearch}
            title="Hazard Detection"
            description="Upload an image and run PPE detection."
            href="/hazard-detection"
            color="bg-orange-100 text-orange-700"
          />

          <QuickAction
            icon={Activity}
            title="Risk Analytics"
            description="Explore risk indicators and trends."
            href="/risk-analytics"
            color="bg-purple-100 text-purple-700"
          />

          <QuickAction
            icon={ShieldCheck}
            title="Compliance"
            description="Review PPE and regulatory checks."
            href="/compliance"
            color="bg-green-100 text-green-700"
          />

          <QuickAction
            icon={FileCheck}
            title="Insurance Intelligence"
            description="Generate and review risk assessments."
            href="/insurance"
            color="bg-blue-100 text-blue-700"
          />

          <QuickAction
            icon={ClipboardCheck}
            title="Site Monitoring"
            description="Review saved site inspections."
            href="/site-monitoring"
            color="bg-amber-100 text-amber-700"
          />

          <QuickAction
            icon={FileText}
            title="Reports"
            description="Access project reports and records."
            href="/reports"
            color="bg-indigo-100 text-indigo-700"
          />
        </div>
      </section>

      {/* ==========================================
          RECENT INSPECTIONS
      ========================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          title="Recent Site Inspections"
          description="The latest inspection records saved in your database."
          action="View Site Monitoring"
          onAction={() => navigate("/site-monitoring")}
        />

        {loadingInspections ? (
          <div className="py-8 text-center text-sm text-gray-500">
            Loading inspection history...
          </div>
        ) : inspectionError ? (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {inspectionError}
          </div>
        ) : inspections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center">
            <ClipboardCheck size={30} className="mx-auto text-gray-400" />

            <p className="mt-3 font-semibold text-gray-700">
              No inspections recorded yet
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Start a PPE detection inspection to populate this section.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inspections.slice(0, 6).map((inspection) => (
              <article
                key={inspection.id}
                className="rounded-xl border border-gray-200 p-4 transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
                      <ClipboardCheck size={19} />
                    </div>

                    <div>
                      <h4 className="font-bold text-gray-900">
                        Inspection #{inspection.id}
                      </h4>

                      <p className="text-xs text-gray-500">
                        {formatDate(inspection.created_at)}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    Saved
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">Image</span>

                    <span className="max-w-[60%] truncate font-medium text-gray-800">
                      {inspection.image_filename || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">Detections</span>

                    <span className="font-semibold text-gray-800">
                      {inspection.detection_count ?? 0}
                    </span>
                  </div>
                </div>

                {inspection.detections?.length > 0 && (
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <p className="mb-2 text-xs font-semibold text-gray-500">
                      Detected objects
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {inspection.detections
                        .slice(0, 4)
                        .map((detection, index) => (
                          <span
                            key={`${inspection.id}-${index}`}
                            className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700"
                          >
                            {detection.class_name}
                          </span>
                        ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ==========================================
          SAFETY ALERTS
      ========================================== */}

      <section
        id="safety-alerts"
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <SectionHeading
          title="Safety Alerts & Notifications"
          description="Review recorded safety alerts and their current status."
          action="Open Risk Analytics"
          onAction={() => navigate("/risk-analytics")}
        />

        <HazardTable
          onRefresh={() => {
            loadInspections();
            loadStatistics();
            loadAlerts();
          }}
        />
      </section>

      {/* ==========================================
          AI AGENT STATUS
      ========================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          title="AI Agent Status"
          description="Monitor the availability of your intelligent safety assistance components."
          action="View AI Agents"
          onAction={() => navigate("/agents")}
        />

        <AgentStatus />
      </section>

      {/* ==========================================
          FOOTER
      ========================================== */}

      <footer className="rounded-2xl border border-gray-200 bg-white px-5 py-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Building2 size={19} className="text-blue-700" />
              <span className="font-bold text-gray-900">BuildSure AI</span>
            </div>

            <p className="mt-1 text-xs text-gray-500">
              Construction Risk Intelligence Platform
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Zap size={13} className="text-green-600" />
              Auto-refresh enabled
            </span>

            <span>•</span>

            <span>30-second refresh interval</span>
          </div>
        </div>

        <div className="mt-4 border-t border-gray-100 pt-3 text-xs leading-5 text-gray-400">
          BuildSure AI provides decision-support information. AI detections and
          preliminary insurance assessments require appropriate human
          verification and do not independently establish regulatory compliance
          or insurance eligibility.
        </div>
      </footer>
    </div>
  );
}
