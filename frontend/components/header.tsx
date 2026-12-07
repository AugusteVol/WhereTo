import { Link } from "react-router-dom";
import { useState } from "react";
import AddLocationAltIcon from "@mui/icons-material/AddLocationAlt";
import AttributionIcon from '@mui/icons-material/Attribution';
import HomeIcon from '@mui/icons-material/Home';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';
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
        <h1><CloudQueueIcon fontSize="medium" aria-hidden="true" />WhereTo</h1>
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
      <nav className="header-nav">
        <Link to="/">
          <HomeIcon fontSize="small" aria-hidden="true" />
          Home
        </Link>
        <Link to="/events">
          <AddLocationAltIcon fontSize="small" aria-hidden="true" />
          Events
        </Link>
        <Link to="/organisations">
          <AttributionIcon fontSize="small" aria-hidden="true" />
          Organisations
        </Link>

      {status === "authenticated" && (
          <Link to="/tickets">
            <ConfirmationNumberIcon fontSize="small" aria-hidden="true" />
            My tickets
          </Link>
      )}
      </nav>
    </header>
  );
}
