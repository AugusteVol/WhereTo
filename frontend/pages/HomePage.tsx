import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <>
      <Link to="/register" role="button">
        Register
      </Link>
      <Link to="/login" role="button">
        Login
      </Link>
      <Link to="/addevent" role="button">
        Add Event
      </Link>
      <h1>homepage</h1>
    </>
  );
}
