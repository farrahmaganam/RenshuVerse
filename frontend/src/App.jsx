
import { useEffect, useRef, useState } from "react";
import "./App.css";
import { supabase } from "./supabaseClient";
import Dashboard from "./components/Dashboard";

function App() {
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState(
    window.location.pathname === "/admin" ? "admin" : "login"
  );
  const [routeVersion, setRouteVersion] = useState(0);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [roleError, setRoleError] = useState("");
  const [roleRetry, setRoleRetry] = useState(0);
  const currentUserId = useRef(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        const nextUserId = nextSession?.user?.id ?? null;
        if (currentUserId.current !== nextUserId) {
          currentUserId.current = nextUserId;
          setRole(null);
          setRoleError("");
          setRoleLoading(Boolean(nextUserId));
        }
        setSession(nextSession);
        setAuthLoading(false);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    function updateRouteVersion() {
      setRouteVersion((version) => version + 1);
    }

    window.addEventListener("popstate", updateRouteVersion);
    return () => window.removeEventListener("popstate", updateRouteVersion);
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;
    let isMounted = true;

    if (!userId) {
      return () => {
        isMounted = false;
      };
    }

    async function loadRole() {
      setRole(null);
      setRoleError("");
      setRoleLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .single();

        if (error) throw error;
        if (data.role !== "admin" && data.role !== "user") {
          throw new Error("Your profile has an unsupported role.");
        }
        if (isMounted) setRole(data.role);
      } catch (error) {
        if (isMounted) {
          setRoleError(
            error.message || "Could not load your account role from Supabase."
          );
        }
      } finally {
        if (isMounted) setRoleLoading(false);
      }
    }

    loadRole();

    return () => {
      isMounted = false;
    };
  }, [session?.user?.id, roleRetry]);

  useEffect(() => {
    if (authLoading || !session || roleLoading || !role || roleError) return;

    const expectedPath = role === "admin" ? "/admin" : "/";
    const pathname = window.location.pathname;
    if (
      pathname !== expectedPath &&
      (pathname === "/" || pathname === "/admin")
    ) {
      window.history.replaceState({}, "", expectedPath);
    } else if (pathname !== "/" && pathname !== "/admin") {
      window.history.replaceState({}, "", expectedPath);
    }
  }, [authLoading, routeVersion, role, roleError, roleLoading, session]);

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("");

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username: username.trim() },
        },
      });

      if (error) {
        setStatus(error.message);
        return;
      }

      setStatus(
        "Account created. Check your email if confirmation is enabled."
      );
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setStatus(error.message);
      return;
    }
  }

  if (authLoading || (session && roleLoading)) {
    return (
      <main className="auth-page">
        <p role="status">Checking your account...</p>
      </main>
    );
  }

  if (session && roleError) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Could not verify your account</h1>
          <p className="status" role="alert">{roleError}</p>
          <button type="button" onClick={() => setRoleRetry((value) => value + 1)}>
            Try again
          </button>
          <button type="button" onClick={() => supabase.auth.signOut()}>
            Log out
          </button>
        </section>
      </main>
    );
  }

  if (session && role) {
    return <Dashboard session={session} role={role} />;
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <img
          src="/RenshuVerse_logo.svg"
          alt="RenshūVerse Logo"
          className="logo"
        />

        <h1>
          {mode === "signup"
            ? "Create account"
            : mode === "admin"
              ? "Admin login"
              : "Log in"}
        </h1>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label>
              Username
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                autoComplete="username"
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              autoComplete={
                mode !== "signup"
                  ? "current-password"
                  : "new-password"
              }
            />
          </label>

          <button type="submit">
            {mode === "signup"
              ? "Sign up"
              : mode === "admin"
                ? "Admin log in"
                : "Log in"}
          </button>
        </form>

        {status && <p className="status">{status}</p>}

        {mode === "login" && (
          <>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setStatus("");
                setMode("signup");
              }}
            >
              Create an account
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setStatus("");
                setMode("admin");
              }}
            >
              Admin login
            </button>
          </>
        )}

        {mode === "signup" && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setStatus("");
              setMode("login");
            }}
          >
            Already have an account?
          </button>
        )}

        {mode === "admin" && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setStatus("");
              setMode("login");
            }}
          >
            Return to user login
          </button>
        )}
      </section>
    </main>
  );
}

export default App;
