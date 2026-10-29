import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const chartColors = [
  "#22a06b",
  "#e8a23a",
  "#ed7548",
  "#dc4545",
  "#315fea",
  "#8b5cf6",
];

export function RiskTrendChart({ inspections = [] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 6);

  const dailyCounts = new Map();

  for (let i = 0; i < 7; i += 1) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);

    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    dailyCounts.set(key, {
      day: date.toLocaleDateString(undefined, { weekday: "short" }),
      inspections: 0,
    });
  }

  inspections.forEach((inspection) => {
    if (!inspection.created_at) return;

    const date = new Date(inspection.created_at);
    if (Number.isNaN(date.getTime())) return;

    date.setHours(0, 0, 0, 0);

    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    if (dailyCounts.has(key)) {
      dailyCounts.get(key).inspections += 1;
    }
  });

  const chartData = Array.from(dailyCounts.values());

  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>Inspection Activity</h2>
          <p>Saved inspections per day · Last 7 days</p>
        </div>
        <span className="panel-count">Live records</span>
      </div>

      {inspections.length === 0 ? (
        <p>No inspection records available to chart yet.</p>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 12, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <YAxis
                allowDecimals={false}
                domain={[0, "auto"]}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="inspections"
                name="Inspections"
                stroke="#315fea"
                strokeWidth={3}
                dot={{ r: 4, fill: "#315fea" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function RiskDistributionChart({ inspections = [] }) {
  const classCounts = new Map();

  inspections.forEach((inspection) => {
    if (!Array.isArray(inspection.detections)) return;

    inspection.detections.forEach((detection) => {
      const className = detection?.class_name?.trim();
      if (!className) return;

      classCounts.set(className, (classCounts.get(className) || 0) + 1);
    });
  });

  const chartData = Array.from(classCounts, ([name, value]) => ({
    name,
    value,
  })).sort((a, b) => b.value - a.value);

  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>Detection Classes</h2>
          <p>Objects detected in the loaded inspection records</p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <p>No detection data available to chart yet.</p>
      ) : (
        <>
          <div className="distribution-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={57}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={chartColors[index % chartColors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="risk-legend">
            {chartData.map((entry, index) => (
              <div className="risk-legend-item" key={entry.name}>
                <span
                  className="risk-legend-dot"
                  style={{
                    backgroundColor: chartColors[index % chartColors.length],
                  }}
                />
                <span>{entry.name}</span>
                <strong>{entry.value}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
