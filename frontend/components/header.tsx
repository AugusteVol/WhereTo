import { Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../src/auth";

export default function Header() {
  const { status, session, error, logout, restoreSession } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    setLogoutError(null);
    try {
      await logout();
    } catch (err) {
      setLogoutError(`Could not end the server session: ${err instanceof Error ? err.message : "Unknown error"}. Please try again.`);
    }
  }

  return (
    <header className="header">
      <div className="header-top">
        <h1>WhereTo</h1>
        {status === "loading" && <span>Checking session...</span>}
        {status === "authenticated" && (
          <div>
            <span>{session?.account.name}</span>{" "}
            <button type="button" onClick={handleLogout}>Log out</button>
          </div>
        )}
        {status === "anonymous" && !logoutError && (
          <div><Link to="/login">Login</Link>{" "}<Link to="/register">Register</Link></div>
        )}
      </div>
      {status === "error" && (
        <p>Could not restore session: {error}{" "}
          <button type="button" onClick={() => void restoreSession().catch(() => undefined)}>Try again</button>
        </p>
      )}
      {logoutError && <p>{logoutError} <button type="button" onClick={handleLogout}>Retry logout</button></p>}
      <div className="header-bottom">
        <input type="search" placeholder="Search" />
        <button type="button">Search</button>
      </div>
      <div>
        <Link to="/" role="button">
          Home
        </Link>
      </div>
      <div>
        <Link to="/events" role="button">
          Events
        </Link>
      </div>
      <div>
        <Link to="/organisations" role="button">
          Organisations
        </Link>
      </div>
      {status === "authenticated" && (
        <div>
          <Link to="/tickets" role="button">
            My tickets
          </Link>
        </div>
      )}
    </header>
  );
}
