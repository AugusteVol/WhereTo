import { useEffect, useState } from "react";
import type { Ticket } from "../types/ticket";
import Header from "../components/header";
import DeleteTicket from "../components/deleteTicket";
import { useAuth } from "../src/auth";

export default function TicketsPage() {
  const { status, authenticatedFetch } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);

  useEffect(() => {
    if (status !== "authenticated") {
      setTickets([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    async function loadTickets() {
      try {
        const response = await authenticatedFetch("/api/accounts/me/tickets");
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = (await response.json()) as Ticket[];
        if (!cancelled) setTickets(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTickets();
    return () => {
      cancelled = true;
    };
  }, [status, authenticatedFetch]);

  return (
    <section>
      <Header />
      <h1>My tickets</h1>
      {ticketToDelete && status === "authenticated" && (
        <DeleteTicket
          key={ticketToDelete.id}
          ticket={ticketToDelete}
          onClose={() => setTicketToDelete(null)}
          onDeleted={(id) => {
            setTickets((current) => current.filter((ticket) => ticket.id !== id));
            setTicketToDelete(null);
          }}
        />
      )}
      {status !== "authenticated" && <p>Please sign in to see your tickets.</p>}
      {status === "authenticated" && loading && <p>Loading tickets, wait...</p>}
      {status === "authenticated" && error && <p>Couldn't load tickets: {error}</p>}
      {status === "authenticated" && !loading && !error && tickets.length === 0 && <p>You have no tickets yet.</p>}
      <ul>
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <h2>{ticket.eventTitle}</h2>
            <p>
              {ticket.category} · {ticket.city} · {ticket.venue}
            </p>
            <p>
              Event date: {new Date(ticket.date).toLocaleString()}
            </p>
            <p>
              Price: {ticket.price} € · Purchased: {new Date(ticket.purchasedAt).toLocaleString()}
            </p>
            <button type="button" onClick={() => setTicketToDelete(ticket)}>Delete ticket</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
