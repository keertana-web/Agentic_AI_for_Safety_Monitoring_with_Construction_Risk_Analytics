import {
  ShieldCheck,
  HardHat,
  ClipboardCheck,
  FileText,
  Activity,
} from "lucide-react";

const agents = [
  {
    name: "Site Risk Agent",
    description: "Analyzes site and environmental risks",
    icon: Activity,
  },
  {
    name: "Safety Agent",
    description: "Evaluates worker safety indicators",
    icon: HardHat,
  },
  {
    name: "Compliance Agent",
    description: "Checks applicable safety requirements",
    icon: ClipboardCheck,
  },
  {
    name: "Reporting Agent",
    description: "Prepares risk summaries and reports",
    icon: FileText,
  },
];

export default function AgentStatus() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h3 className="text-lg font-bold text-slate-800">AI Agent Overview</h3>

        <p className="mt-1 text-sm text-slate-500">Planned platform agents</p>
      </div>

      <div className="space-y-4">
        {agents.map((agent) => {
          const Icon = agent.icon;

          return (
            <div
              key={agent.name}
              className="flex items-center gap-4 rounded-xl border border-slate-100 p-4"
            >
              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <Icon size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="font-semibold text-slate-800">{agent.name}</h4>

                <p className="mt-1 text-xs text-slate-500">
                  {agent.description}
                </p>
              </div>

              <span className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                Planned
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
