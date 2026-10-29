import { recentAlerts } from "../data/dashboardData";

function getRiskStyle(risk) {
  switch (risk) {
    case "Critical":
      return "bg-red-100 text-red-700";

    case "High":
      return "bg-orange-100 text-orange-700";

    case "Medium":
      return "bg-yellow-100 text-yellow-700";

    default:
      return "bg-green-100 text-green-700";
  }
}

function getStatusStyle(status) {
  switch (status) {
    case "Open":
      return "bg-red-50 text-red-600";

    case "Reviewing":
      return "bg-blue-50 text-blue-600";

    default:
      return "bg-green-50 text-green-600";
  }
}

export default function HazardTable() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 p-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800">
            Recent Site Alerts
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Illustrative construction safety alerts
          </p>
        </div>

        <button className="text-sm font-semibold text-orange-600 hover:text-orange-700">
          View all
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-4">Hazard</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4">Risk Level</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Time</th>
            </tr>
          </thead>

          <tbody>
            {recentAlerts.map((alert) => (
              <tr
                key={alert.id}
                className="border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-800">
                  {alert.hazard}
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                  {alert.location}
                </td>

                <td className="whitespace-nowrap px-6 py-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getRiskStyle(
                      alert.risk
                    )}`}
                  >
                    {alert.risk}
                  </span>
                </td>

                <td className="whitespace-nowrap px-6 py-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(
                      alert.status
                    )}`}
                  >
                    {alert.status}
                  </span>
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                  {alert.time}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
