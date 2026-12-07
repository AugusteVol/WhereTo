import { useEffect, useState } from "react";
import type { Ticket } from "../types/ticket";
import type { PagedResult } from "../types/paged";
import Header from "../components/header";
import DeleteTicket from "../components/deleteTicket";
import { useAuth } from "../src/auth";

const PAGE_SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function TicketsPage() {
  const { status, authenticatedFetch } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);

  useEffect(() => {
    if (status !== "authenticated") {
      setTickets([]);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    async function loadTickets() {
      try {
        const response = await authenticatedFetch(`/api/accounts/me/tickets?page=${page}&pageSize=${pageSize}`);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = (await response.json()) as PagedResult<Ticket>;
        if (cancelled) return;
        if (data.items.length === 0 && data.totalPages > 0 && page > data.totalPages) {
          setPage(data.totalPages);
          return;
        }
        setTickets(data.items);
        setTotalPages(data.totalPages);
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
  }, [status, authenticatedFetch, page, pageSize, reloadKey]);

  return (
    <main className="page">
      <Header />
      <h1>My tickets</h1>
      {ticketToDelete && status === "authenticated" && (
        <DeleteTicket
          key={ticketToDelete.id}
          ticket={ticketToDelete}
          onClose={() => setTicketToDelete(null)}
          onDeleted={() => {
            setReloadKey((key) => key + 1);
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
          <li className="card" key={ticket.id}>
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
      {status === "authenticated" && !loading && !error && totalPages > 0 && (
        <nav>
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Previous
          </button>
          <span>
            {" "}Page {page} of {totalPages}{" "}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>
            Next
          </button>
          <label>
            {" "}Per page{" "}
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </nav>
      )}
    </main>
  );
}
