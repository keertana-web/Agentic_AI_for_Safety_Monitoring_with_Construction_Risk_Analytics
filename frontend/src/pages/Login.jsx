// import { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { ShieldCheck, Eye, EyeOff, Lock, Mail } from "lucide-react";

// export default function Login() {
//   const navigate = useNavigate();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   async function handleLogin(event) {
//     event.preventDefault();
//     setError("");

//     if (!email.trim() || !password) {
//       setError("Please enter your email and password.");
//       return;
//     }

//     setLoading(true);

//     try {
//       const response = await fetch("/api/auth/login", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           email: email.trim(),
//           password,
//         }),
//       });

//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.detail || "Login failed.");
//       }

//       localStorage.setItem("access_token", data.access_token);
//       localStorage.setItem("user", JSON.stringify(data.user));

//       navigate("/", { replace: true });
//     } catch (err) {
//       setError(err.message || "Unable to connect to the server.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
//       <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
//         <div className="mb-8 text-center">
//           <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600">
//             <ShieldCheck size={34} className="text-white" />
//           </div>

//           <h1 className="text-3xl font-bold text-white">BuildSure AI</h1>

//           <p className="mt-2 text-sm text-slate-400">
//             Construction Safety Intelligence Platform
//           </p>
//         </div>

//         <div className="mb-6">
//           <h2 className="text-xl font-semibold text-white">Welcome Back</h2>
//           <p className="mt-1 text-sm text-slate-400">
//             Sign in to access your safety dashboard.
//           </p>
//         </div>

//         <form onSubmit={handleLogin} className="space-y-5">
//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-300">
//               Email Address
//             </label>

//             <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 px-3">
//               <Mail size={18} className="text-slate-400" />

//               <input
//                 type="email"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 placeholder="Enter your email"
//                 autoComplete="email"
//                 required
//                 className="w-full bg-transparent px-3 py-3 text-white outline-none placeholder:text-slate-500"
//               />
//             </div>
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-300">
//               Password
//             </label>

//             <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 px-3">
//               <Lock size={18} className="text-slate-400" />

//               <input
//                 type={showPassword ? "text" : "password"}
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 placeholder="Enter your password"
//                 autoComplete="current-password"
//                 required
//                 className="w-full bg-transparent px-3 py-3 text-white outline-none placeholder:text-slate-500"
//               />

//               <button
//                 type="button"
//                 onClick={() => setShowPassword(!showPassword)}
//                 className="text-slate-400 hover:text-white"
//                 aria-label={showPassword ? "Hide password" : "Show password"}
//               >
//                 {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
//               </button>
//             </div>
//           </div>

//           {error && (
//             <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
//               {error}
//             </div>
//           )}

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
//           >
//             {loading ? "Signing in..." : "Sign In"}
//           </button>
//         </form>

//         <p className="mt-6 text-center text-sm text-slate-400">
//           Don't have an account?{" "}
//           <Link
//             to="/register"
//             className="font-semibold text-blue-400 hover:text-blue-300"
//           >
//             Register
//           </Link>
//         </p>

//         <p className="mt-8 text-center text-xs text-slate-500">
//           BuildSure AI · Construction Safety Management
//         </p>
//       </div>
//     </div>
//   );
// }

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Eye, EyeOff, Lock, Mail } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed.");
      }

      // Only normal users can access this portal.
      if (data.user?.role?.toLowerCase() !== "user") {
        throw new Error(
          "Please use the Admin Login page for administrator access."
        );
      }

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
        {/* Logo and Heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600">
            <ShieldCheck size={34} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold text-white">BuildSure AI</h1>

          <p className="mt-2 text-sm text-slate-400">
            Construction Safety Intelligence Platform
          </p>
        </div>

        {/* Login Heading */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white">Welcome Back</h2>

          <p className="mt-1 text-sm text-slate-400">
            Sign in to access your safety dashboard.
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email Address
            </label>

            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 px-3">
              <Mail size={18} className="text-slate-400" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                required
                className="w-full bg-transparent px-3 py-3 text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Password
            </label>

            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 px-3">
              <Lock size={18} className="text-slate-400" />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full bg-transparent px-3 py-3 text-white outline-none placeholder:text-slate-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Registration Link */}
        <p className="mt-6 text-center text-sm text-slate-400">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Register
          </Link>
        </p>

        {/* Admin Login Link */}
        <div className="mt-5 border-t border-slate-700 pt-5 text-center">
          <p className="text-sm text-slate-400">Are you an administrator?</p>

          <Link
            to="/admin-login"
            className="mt-2 inline-block font-semibold text-purple-400 transition hover:text-purple-300"
          >
            Admin Login →
          </Link>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-slate-500">
          BuildSure AI · Construction Safety Management
        </p>
      </div>
    </div>
  );
}
