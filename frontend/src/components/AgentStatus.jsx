import { Bot, CheckCircle2, Clock3, Activity } from "lucide-react";

const agents = [
  {
    name: "PPE Detection Agent",
    description: "Personal protective equipment",
    status: "Ready",
    icon: Bot,
  },
  {
    name: "Hazard Analysis Agent",
    description: "Site hazard assessment",
    status: "Ready",
    icon: Activity,
  },
  {
    name: "Compliance Agent",
    description: "Safety rules and compliance",
    status: "Standby",
    icon: Clock3,
  },
];

export default function AgentStatus() {
  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>AI Agent Status</h2>
          <p>Current readiness of safety agents</p>
        </div>
        <span className="panel-count">3 agents</span>
      </div>

      <div className="agent-list">
        {agents.map(({ name, description, status, icon: Icon }) => (
          <div className="agent-row" key={name}>
            <div className="agent-icon">
              <Icon size={19} />
            </div>
            <div className="agent-details">
              <strong>{name}</strong>
              <span>{description}</span>
            </div>
            <span
              className={`agent-status ${
                status === "Ready" ? "ready" : "standby"
              }`}
            >
              {status === "Ready" ? (
                <CheckCircle2 size={14} />
              ) : (
                <Clock3 size={14} />
              )}
              {status}
            </span>
          </div>
        ))}
      </div>
      <p className="demo-note">
        Illustrative status until live agent services are connected.
      </p>
    </section>
  );
}
