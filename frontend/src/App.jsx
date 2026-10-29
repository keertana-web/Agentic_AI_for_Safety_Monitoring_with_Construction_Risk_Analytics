// import {
//   ShieldAlert,
//   Users,
//   HardHat,
//   Bell,
//   Activity,
//   Camera,
//   ChartNoAxesCombined,
//   ClipboardCheck,
//   Bot,
//   FileText,
//   Settings,
//   Upload,
//   X,
// } from "lucide-react";
// import { useState } from "react";

// import "./App.css";

// function App() {
//   const [selectedImage, setSelectedImage] = useState(null);
//   const [previewUrl, setPreviewUrl] = useState("");
//   const [detectionResult, setDetectionResult] = useState(null);
//   const [isDetecting, setIsDetecting] = useState(false);
//   const [detectionError, setDetectionError] = useState("");

//   function handleImageChange(event) {
//     const file = event.target.files?.[0];
//     if (!file) return;

//     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
//       setDetectionError("Choose a JPG, PNG, or WebP image.");
//       return;
//     }

//     if (file.size > 10 * 1024 * 1024) {
//       setDetectionError("Image size must be 10 MB or smaller.");
//       return;
//     }

//     setSelectedImage(file);
//     setPreviewUrl(URL.createObjectURL(file));
//     setDetectionResult(null);
//     setDetectionError("");
//   }

//   async function handleDetectPPE() {
//     if (!selectedImage) {
//       setDetectionError("Please select an image first.");
//       return;
//     }

//     setIsDetecting(true);
//     setDetectionError("");
//     setDetectionResult(null);

//     try {
//       const formData = new FormData();
//       formData.append("file", selectedImage);

//       const response = await fetch("http://127.0.0.1:8000/api/detection/ppe", {
//         method: "POST",
//         body: formData,
//       });

//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.detail || "PPE detection failed.");
//       }

//       setDetectionResult(data);
//     } catch (error) {
//       setDetectionError(
//         error.message || "Could not connect to the BuildSure AI backend."
//       );
//     } finally {
//       setIsDetecting(false);
//     }
//   }

//   function clearSelectedImage() {
//     if (previewUrl) URL.revokeObjectURL(previewUrl);
//     setSelectedImage(null);
//     setPreviewUrl("");
//     setDetectionResult(null);
//     setDetectionError("");
//   }
//   const menuItems = [
//     { label: "Overview", icon: ChartNoAxesCombined },
//     { label: "Site Monitoring", icon: Camera },
//     { label: "Hazard Detection", icon: ShieldAlert },
//     { label: "Risk Analytics", icon: Activity },
//     { label: "Compliance", icon: ClipboardCheck },
//     { label: "AI Agents", icon: Bot },
//     { label: "Reports", icon: FileText },
//   ];

//   const stats = [
//     {
//       title: "Overall Risk Score",
//       value: "72/100",
//       subtitle: "Sample score",
//       icon: ShieldAlert,
//       color: "red",
//     },
//     {
//       title: "Active Hazards",
//       value: "08",
//       subtitle: "Sample hazards",
//       icon: Activity,
//       color: "orange",
//     },
//     {
//       title: "Workers Monitored",
//       value: "24",
//       subtitle: "Sample worker count",
//       icon: Users,
//       color: "blue",
//     },
//     {
//       title: "Safety Violations",
//       value: "05",
//       subtitle: "Sample violations",
//       icon: HardHat,
//       color: "purple",
//     },
//   ];

//   const alerts = [
//     {
//       hazard: "Worker without helmet",
//       location: "Zone A",
//       risk: "High",
//       time: "10:30 AM",
//     },
//     {
//       hazard: "Equipment proximity",
//       location: "Zone B",
//       risk: "Medium",
//       time: "10:15 AM",
//     },
//     {
//       hazard: "Restricted area entry",
//       location: "Zone C",
//       risk: "Critical",
//       time: "09:45 AM",
//     },
//   ];

//   return (
//     <div className="app-layout">
//       <aside className="sidebar">
//         <div className="brand">
//           <div className="brand-icon">
//             <HardHat size={28} />
//           </div>

//           <div>
//             <h2>BuildSure AI</h2>
//             <p>Construction Intelligence</p>
//           </div>
//         </div>

//         <p className="menu-heading">MAIN MENU</p>

//         <nav className="navigation">
//           {menuItems.map((item, index) => {
//             const Icon = item.icon;

//             return (
//               <button
//                 key={item.label}
//                 className={`nav-item ${index === 0 ? "active" : ""}`}
//                 type="button"
//               >
//                 <Icon size={19} />
//                 <span>{item.label}</span>
//               </button>
//             );
//           })}
//         </nav>

//         <div className="sidebar-bottom">
//           <Settings size={18} />
//           <span>Settings</span>
//         </div>
//       </aside>

//       <main className="main-content">
//         <header className="topbar">
//           <div>
//             <h2>Construction Risk Intelligence</h2>
//             <p>Monitor site safety and identify potential hazards.</p>
//           </div>

//           <button
//             className="notification-button"
//             type="button"
//             aria-label="Notifications"
//           >
//             <Bell size={21} />
//           </button>
//         </header>

//         <div className="dashboard-content">
//           <section className="welcome-section">
//             <div>
//               <p className="eyebrow">CONSTRUCTION SAFETY PLATFORM</p>
//               <h1>Dashboard Overview</h1>
//               <p>Here is your construction site safety overview.</p>
//             </div>

//             <button className="primary-button" type="button">
//               <ShieldAlert size={18} />
//               View Risks
//             </button>
//           </section>

//           <section className="stats-grid">
//             {stats.map((stat) => {
//               const Icon = stat.icon;

//               return (
//                 <article className="stat-card" key={stat.title}>
//                   <div>
//                     <p className="stat-title">{stat.title}</p>
//                     <h2>{stat.value}</h2>
//                     <p className="stat-subtitle">{stat.subtitle}</p>
//                   </div>

//                   <div className={`stat-icon ${stat.color}`}>
//                     <Icon size={23} />
//                   </div>
//                 </article>
//               );
//             })}
//           </section>

//           <section className="content-grid">
//             <article className="panel">
//               <h3>Site Monitoring</h3>
//               <p className="panel-description">
//                 Construction image and video monitoring
//               </p>

//               <div className="monitoring-placeholder">
//                 {!previewUrl ? (
//                   <>
//                     <Camera size={42} />
//                     <h4>Analyze a construction-site image</h4>
//                     <p>Select a JPG, PNG, or WebP image to begin.</p>

//                     <label className="primary-button upload-label">
//                       <Upload size={18} />
//                       Choose image
//                       <input
//                         type="file"
//                         accept="image/jpeg,image/png,image/webp"
//                         onChange={handleImageChange}
//                         hidden
//                       />
//                     </label>
//                   </>
//                 ) : (
//                   <>
//                     <div className="preview-header">
//                       <h4>Selected site image</h4>
//                       <button
//                         type="button"
//                         className="clear-image-button"
//                         onClick={clearSelectedImage}
//                         aria-label="Clear selected image"
//                       >
//                         <X size={18} />
//                       </button>
//                     </div>

//                     <img
//                       src={previewUrl}
//                       alt="Selected construction site"
//                       className="site-image-preview"
//                     />

//                     <p>{selectedImage?.name}</p>

//                     <button
//                       type="button"
//                       className="primary-button"
//                       onClick={handleDetectPPE}
//                       disabled={isDetecting}
//                     >
//                       {isDetecting ? "Analyzing image..." : "Run PPE detection"}
//                     </button>
//                   </>
//                 )}

//                 {detectionError && (
//                   <p role="alert" className="detection-error">
//                     {detectionError}
//                   </p>
//                 )}

//                 {detectionResult && (
//                   <div className="detection-results">
//                     <h4>Detection Results</h4>
//                     <p>
//                       Objects detected: <strong>{detectionResult.count}</strong>
//                     </p>

//                     {detectionResult.detections.length === 0 ? (
//                       <p>
//                         No objects detected above the model's confidence
//                         threshold.
//                       </p>
//                     ) : (
//                       <div className="table-wrapper">
//                         <table>
//                           <thead>
//                             <tr>
//                               <th>Class</th>
//                               <th>Confidence</th>
//                               <th>Bounding box (x1, y1, x2, y2)</th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {detectionResult.detections.map((item, index) => (
//                               <tr key={`${item.class_id}-${index}`}>
//                                 <td>{item.class_name}</td>
//                                 <td>{(item.confidence * 100).toFixed(1)}%</td>
//                                 <td>
//                                   {item.bbox
//                                     .map((n) => n.toFixed(1))
//                                     .join(", ")}
//                                 </td>
//                               </tr>
//                             ))}
//                           </tbody>
//                         </table>
//                       </div>
//                     )}

//                     <p className="sample-note">
//                       AI predictions are preliminary and require human
//                       verification. No detection does not prove that a site is
//                       safe.
//                     </p>
//                   </div>
//                 )}
//               </div>
//             </article>

//             <article className="panel">
//               <h3>Risk Summary</h3>
//               <p className="panel-description">
//                 Illustrative risk distribution
//               </p>

//               <div className="risk-summary">
//                 <div className="risk-row">
//                   <span className="risk-dot green-dot" />
//                   <span>Low risk</span>
//                   <strong>12</strong>
//                 </div>

//                 <div className="risk-row">
//                   <span className="risk-dot yellow-dot" />
//                   <span>Medium risk</span>
//                   <strong>18</strong>
//                 </div>

//                 <div className="risk-row">
//                   <span className="risk-dot orange-dot" />
//                   <span>High risk</span>
//                   <strong>8</strong>
//                 </div>

//                 <div className="risk-row">
//                   <span className="risk-dot red-dot" />
//                   <span>Critical risk</span>
//                   <strong>3</strong>
//                 </div>
//               </div>

//               <p className="sample-note">
//                 Demo values only — no live detections yet.
//               </p>
//             </article>
//           </section>

//           <section className="panel alerts-panel">
//             <div className="panel-header">
//               <div>
//                 <h3>Recent Site Alerts</h3>
//                 <p className="panel-description">
//                   Illustrative construction safety alerts
//                 </p>
//               </div>

//               <span className="alert-count">3 alerts</span>
//             </div>

//             <div className="table-wrapper">
//               <table>
//                 <thead>
//                   <tr>
//                     <th>Hazard</th>
//                     <th>Location</th>
//                     <th>Risk Level</th>
//                     <th>Time</th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {alerts.map((alert) => (
//                     <tr key={alert.hazard}>
//                       <td>{alert.hazard}</td>
//                       <td>{alert.location}</td>
//                       <td>
//                         <span
//                           className={`risk-badge ${alert.risk.toLowerCase()}`}
//                         >
//                           {alert.risk}
//                         </span>
//                       </td>
//                       <td>{alert.time}</td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           </section>

//           <footer className="dashboard-footer">
//             BuildSure AI · Construction Risk Intelligence Platform
//             <br />
//             Prototype dashboard — sample data only
//           </footer>
//         </div>
//       </main>
//     </div>
//   );
// }

// export default App;

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import SiteMonitoring from "./pages/SiteMonitoring";
import HazardDetection from "./pages/HazardDetection";
import RiskAnalytics from "./pages/RiskAnalytics";
import Compliance from "./pages/Compliance";
import Agents from "./pages/Agents";
import Reports from "./pages/Reports";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/site-monitoring" element={<SiteMonitoring />} />
          <Route path="/hazard-detection" element={<HazardDetection />} />
          <Route path="/risk-analytics" element={<RiskAnalytics />} />
          <Route path="/compliance" element={<Compliance />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
