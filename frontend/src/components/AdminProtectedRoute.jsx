import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

export default function AdminProtectedRoute() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setStatus("unauthorized");
      return;
    }

    let cancelled = false;

    async function verifyAdmin() {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Authentication failed.");
        }

        const user = await response.json();

        if (cancelled) return;

        localStorage.setItem("user", JSON.stringify(user));

        if (user.role === "admin") {
          setStatus("authorized");
        } else {
          setStatus("forbidden");
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user");
          setStatus("unauthorized");
        }
      }
    }

    verifyAdmin();

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Verifying administrator access...
      </div>
    );
  }

  if (status === "unauthorized") {
    return <Navigate to="/admin-login" replace />;
  }

  if (status === "forbidden") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
