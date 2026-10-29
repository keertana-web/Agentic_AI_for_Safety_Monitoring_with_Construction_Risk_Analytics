import { ShieldAlert, Users, HardHat, Siren } from "lucide-react";

export const statistics = [
  {
    title: "Overall Risk Score",
    value: "72/100",
    subtitle: "High risk · Sample data",
    icon: ShieldAlert,
    color: "bg-red-100 text-red-600",
  },
  {
    title: "Active Hazards",
    value: "08",
    subtitle: "Sample detected hazards",
    icon: Siren,
    color: "bg-orange-100 text-orange-600",
  },
  {
    title: "Workers Monitored",
    value: "24",
    subtitle: "Sample worker count",
    icon: Users,
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Safety Violations",
    value: "05",
    subtitle: "Sample violations",
    icon: HardHat,
    color: "bg-purple-100 text-purple-600",
  },
];

export const riskDistribution = [
  { name: "Low", value: 12 },
  { name: "Medium", value: 18 },
  { name: "High", value: 8 },
  { name: "Critical", value: 3 },
];

export const riskTrend = [
  { day: "Mon", score: 35 },
  { day: "Tue", score: 42 },
  { day: "Wed", score: 38 },
  { day: "Thu", score: 58 },
  { day: "Fri", score: 49 },
  { day: "Sat", score: 72 },
  { day: "Sun", score: 61 },
];

export const recentAlerts = [
  {
    id: 1,
    hazard: "Worker without helmet",
    location: "Zone A",
    risk: "High",
    status: "Open",
    time: "10:30 AM",
  },
  {
    id: 2,
    hazard: "Equipment proximity",
    location: "Zone B",
    risk: "Medium",
    status: "Reviewing",
    time: "10:15 AM",
  },
  {
    id: 3,
    hazard: "Restricted area entry",
    location: "Zone C",
    risk: "Critical",
    status: "Open",
    time: "09:45 AM",
  },
  {
    id: 4,
    hazard: "Missing safety vest",
    location: "Zone A",
    risk: "High",
    status: "Resolved",
    time: "09:20 AM",
  },
];
