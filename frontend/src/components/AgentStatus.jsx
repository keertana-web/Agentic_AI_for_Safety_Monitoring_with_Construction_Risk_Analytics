import {
  Bot,
  CheckCircle2,
  Clock3,
  Activity,
  ScanSearch,
  ShieldCheck,
  ClipboardCheck,
  ArrowRight,
  Info,
  Cpu,
  Workflow,
} from "lucide-react";

const agents = [
  {
    id: "ppe",
    name: "PPE Detection Agent",
    description:
      "Analyzes construction inspection images and identifies supported PPE detection labels.",
    category: "Computer Vision",
    status: "Ready",
    icon: ScanSearch,
    color: "blue",
    capabilities: ["Image processing", "PPE detection", "Confidence analysis"],
  },
  {
    id: "hazard",
    name: "Hazard Analysis Agent",
    description:
      "Evaluates recorded safety violations and supports site risk assessment.",
    category: "Risk Intelligence",
    status: "Ready",
    icon: ShieldCheck,
    color: "orange",
    capabilities: [
      "Risk evaluation",
      "Severity classification",
      "Safety findings",
    ],
  },
  {
    id: "compliance",
    name: "Compliance Agent",
    description:
      "Supports safety checklist reviews and regulatory compliance tracking.",
    category: "Compliance Monitoring",
    status: "Standby",
    icon: ClipboardCheck,
    color: "purple",
    capabilities: [
      "PPE checklist",
      "Regulatory review",
      "Inspection verification",
    ],
  },
];

const styles = {
  blue: {
    icon: "bg-blue-100 text-blue-700",
    badge: "bg-blue-50 text-blue-700",
  },
  orange: {
    icon: "bg-orange-100 text-orange-700",
    badge: "bg-orange-50 text-orange-700",
  },
  purple: {
    icon: "bg-purple-100 text-purple-700",
    badge: "bg-purple-50 text-purple-700",
  },
};

export default function AgentStatus() {
  const readyCount = agents.filter((agent) => agent.status === "Ready").length;

  const standbyCount = agents.filter(
    (agent) => agent.status === "Standby"
  ).length;

  return (
    <section className="space-y-5">
      {/* ==========================================
          SUMMARY
      ========================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Configured Capabilities
            </p>

            <Bot size={20} className="text-blue-700" />
          </div>

          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {agents.length}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Defined application components
          </p>
        </div>

        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-green-800">
              Configured as Ready
            </p>

            <CheckCircle2 size={20} className="text-green-700" />
          </div>

          <h3 className="mt-2 text-2xl font-bold text-green-900">
            {readyCount}
          </h3>

          <p className="mt-1 text-xs text-green-700">Demo readiness labels</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-amber-800">Standby</p>

            <Clock3 size={20} className="text-amber-700" />
          </div>

          <h3 className="mt-2 text-2xl font-bold text-amber-900">
            {standbyCount}
          </h3>

          <p className="mt-1 text-xs text-amber-700">Demo standby labels</p>
        </div>
      </div>

      {/* ==========================================
          AGENT HEADING
      ========================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={20} className="text-blue-700" />

            <h3 className="font-bold text-slate-900">
              Platform Agent Capabilities
            </h3>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Overview of the configured safety intelligence components.
          </p>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          {agents.length} components
        </span>
      </div>

      {/* ==========================================
          AGENT CARDS
      ========================================== */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => {
          const Icon = agent.icon;
          const style = styles[agent.color];

          const isReady = agent.status === "Ready";

          return (
            <article
              key={agent.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
            >
              {/* Card top */}

              <div className="flex items-start justify-between gap-3">
                <div className={`rounded-xl p-3 ${style.icon}`}>
                  <Icon size={24} />
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    isReady
                      ? "bg-green-50 text-green-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {isReady ? <CheckCircle2 size={14} /> : <Clock3 size={14} />}

                  {agent.status}
                </span>
              </div>

              {/* Agent details */}

              <div className="mt-5">
                <span
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${style.badge}`}
                >
                  {agent.category}
                </span>

                <h4 className="mt-3 text-base font-bold text-slate-900">
                  {agent.name}
                </h4>

                <p className="mt-2 min-h-16 text-sm leading-6 text-slate-500">
                  {agent.description}
                </p>
              </div>

              {/* Capabilities */}

              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Capabilities
                </p>

                <div className="space-y-2">
                  {agent.capabilities.map((capability) => (
                    <div
                      key={capability}
                      className="flex items-center gap-2 text-xs text-slate-600"
                    >
                      <CheckCircle2
                        size={14}
                        className="shrink-0 text-green-600"
                      />

                      {capability}
                    </div>
                  ))}
                </div>
              </div>

              {/* Status footer */}

              <div className="mt-4 rounded-lg bg-slate-50 px-3 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isReady ? "bg-green-500" : "bg-amber-500"
                    }`}
                  />

                  <span className="text-xs font-medium text-slate-600">
                    {isReady
                      ? "Configured application capability"
                      : "Available for workflow integration"}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* ==========================================
          SYSTEM INFORMATION
      ========================================== */}

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-white p-2 text-blue-700">
            <Info size={20} />
          </div>

          <div>
            <h4 className="text-sm font-bold text-blue-900">
              Agent monitoring information
            </h4>

            <p className="mt-1 text-xs leading-5 text-blue-800">
              Ready and Standby are illustrative configuration labels from this
              component. They do not represent verified live agent processes,
              health checks or autonomous execution. Live monitoring requires
              backend agent health and execution endpoints.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
