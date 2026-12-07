import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { OrganizationEvent } from "../types/organization";
import Header from "../components/header";

export default function OrganizationEvents() {
  const { id } = useParams();
  const [events, setEvents] = useState<OrganizationEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadEvents() {
      try {
        const response = await fetch(`/api/organizations/${id}/events`);

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as OrganizationEvent[];
        if (!cancelled) {
          setEvents(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="page">
      <Header />
      <h1>Organisation events</h1>
      {loading && <p>Loading events, wait...</p>}
      {error && <p>Couldn't load events: {error}</p>}
      {!loading && !error && events.length === 0 && <p>There are currently no events!</p>}
      <ul>
        {events.map((event) => (
          <li className="card" key={event.id}>
            <h2>{event.title}</h2>
            <p>
              {event.category} · {event.city} · {event.venue}
            </p>
            <p>
              {new Date(event.date).toLocaleString()} — {event.price} €
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}