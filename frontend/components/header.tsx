import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header className="header">
      <div className="header-top">
        <h1>WhereTo</h1>
        <button type="button">Profile</button>
      </div>
      <div className="header-bottom">
        <input type="search" placeholder="Search" />
        <button type="button">Search</button>
      </div>
      <div>
        <Link to="/events" role="button">
          Events
        </Link>
      </div>
    </header>
  );
}
