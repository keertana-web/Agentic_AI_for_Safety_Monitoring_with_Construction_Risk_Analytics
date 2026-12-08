import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {
  const [authenticated, setAuthenticated] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setAuthenticated(false);
      return;
    }

    let cancelled = false;

    async function verifyToken() {
      try {
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Authentication failed.");
        }

        const user = await response.json();

        if (!cancelled) {
          localStorage.setItem("user", JSON.stringify(user));
          setAuthenticated(true);
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user");
          setAuthenticated(false);
        }
      }
    }

    verifyToken();

    return () => {
      cancelled = true;
    };
  }, []);

  if (authenticated === null) {
    return <div className="p-6">Verifying authentication...</div>;
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
