
import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabaseClient";
import Dashboard from "./Dashboard";

function App() {
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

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
    }
  }

  if (loading) {
    return (
      <main className="auth-page">
        <p>Loading...</p>
      </main>
    );
  }

  // Redirect to Dashboard after login
  if (session) {
    return <Dashboard session={session} />;
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <img
          src="/RenshuVerse_logo.svg"
          alt="RenshūVerse Logo"
          className="logo"
        />

        <h1>{mode === "login" ? "Log in" : "Create account"}</h1>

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
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
            />
          </label>

          <button type="submit">
            {mode === "login" ? "Log in" : "Sign up"}
          </button>
        </form>

        {status && <p className="status">{status}</p>}

        <button
          type="button"
          className="link-button"
          onClick={() => {
            setStatus("");
            setMode(mode === "login" ? "signup" : "login");
          }}
        >
          {mode === "login"
            ? "Create an account"
            : "Already have an account?"}
        </button>
      </section>
    </main>
  );
}

export default App;
