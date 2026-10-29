
import { useState } from "react";
import {
  Bot,
  Plus,
  X,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import AgentStatus from "../components/AgentStatus";

const agentTypes = [
  "PPE Compliance Agent",
  "Hazard Detection Agent",
  "Site Monitoring Agent",
  "Safety Reporting Agent",
  "Custom Agent",
];

export default function Agents() {
  const [showForm, setShowForm] = useState(false);
  const [agents, setAgents] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState(agentTypes[0]);
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  function handleAddAgent(event) {
    event.preventDefault();
    setMessage("");

    const newAgent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim(),
      type,
      description: description.trim(),
      status: "Created",
    };

    setAgents((currentAgents) => [...currentAgents, newAgent]);
    setName("");
    setType(agentTypes[0]);
    setDescription("");
    setShowForm(false);
    setMessage("Agent added successfully.");
  }

  function handleRemoveAgent(id) {
    setAgents((currentAgents) =>
      currentAgents.filter((agent) => agent.id !== id)
    );
    setMessage("Agent removed.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            AI Agent Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View existing agents and create new agent configurations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((current) => !current);
            setMessage("");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? "Cancel" : "Add New Agent"}
        </button>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {message}
        </div>
      )}

      {/* Existing agent status section — preserved */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Existing Agents
        </h2>
        <AgentStatus />
      </section>

      {/* Add agent form */}
      {showForm && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Bot size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Create New Agent
              </h2>
              <p className="text-sm text-slate-500">
                Enter the details for your agent configuration.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddAgent} className="space-y-5">
            <div>
              <label
                htmlFor="agent-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Agent Name
              </label>
              <input
                id="agent-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Helmet Compliance Monitor"
                maxLength={80}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="agent-type"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Agent Type
              </label>
              <select
                id="agent-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {agentTypes.map((agentType) => (
                  <option key={agentType} value={agentType}>
                    {agentType}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="agent-description"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="agent-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe what this agent is intended to monitor..."
                rows={4}
                maxLength={500}
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Create Agent
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Newly created agents */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Custom Agents
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Agent configurations created from this page.
          </p>
        </div>

        {agents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <Bot size={34} className="mx-auto text-slate-400" />
            <h3 className="mt-3 font-semibold text-slate-800">
              No custom agents yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Select Add New Agent to create your first configuration.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => (
              <article
                key={agent.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                    <Bot size={23} />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveAgent(agent.id)}
                    aria-label={`Remove ${agent.name}`}
                    title="Remove agent"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <h3 className="mt-4 break-words font-semibold text-slate-900">
                  {agent.name}
                </h3>

                <p className="mt-1 text-sm text-blue-700">{agent.type}</p>

                <p className="mt-3 min-h-10 whitespace-pre-wrap break-words text-sm text-slate-600">
                  {agent.description || "No description provided."}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                  <CheckCircle2 size={16} className="text-slate-500" />
                  <span className="text-xs font-medium text-slate-600">
                    Configuration created · Not deployed
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs leading-5 text-slate-500">
        Custom agents are currently stored in page memory. They disappear
        when you refresh the page. Creating an agent here does not start an
        AI process or connect it to live site monitoring.
      </p>
    </div>
  );
}
