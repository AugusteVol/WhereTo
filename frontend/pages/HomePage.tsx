import { Link } from "react-router-dom";
import Header from "../components/header";
import "../index.css";

export default function HomePage() {
  return (
    <>
      <Header />
      <Link to="/register" role="button">
        Register
      </Link>
      <Link to="/login" role="button">
        Login
      </Link>
      <h1>homepage</h1>
    </>
  );
}
