import { useEffect, useState } from "react";
import type { EventItem } from "../types/event";
import CreateEvent from "../components/createEvent";
import DeleteEvent from "../components/deleteEvent";
import EditEvent from "../components/editEvent";
import Header from "../components/header";
import { useAuth } from "../src/auth";

export default function EventsPage() {
  const { status, role } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null);

  useEffect(() => {
    if (status !== "authenticated" || role !== "Admin") {
      setEventToDelete(null);
      setEventToEdit(null);
    }
  }, [status, role]);

  useEffect(() => {
    let cancelled = false;
    async function loadEvents(){
      try{
        const response = await fetch("/api/events");

        if(!response.ok){
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as EventItem[];
        if(!cancelled){
          setEvents(data);
        } 
      }
      catch (err){
        if(!cancelled){
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      }
      finally{
        if(!cancelled) setLoading(false);
      }
    }

    loadEvents();
    return () =>{
      cancelled = true;
    };
  },[])

  return(
    <section>
      <Header />
      <h1>Events</h1>
      {status === "authenticated" && role === "Admin" && (
        <button onClick={() => setShowCreate(true)}>Create event</button>
      )}
      {showCreate && status === "authenticated" && role === "Admin" && <CreateEvent onClose={() => setShowCreate(false)} />}
      {eventToEdit && status === "authenticated" && role === "Admin" && (
        <EditEvent
          key={eventToEdit.id}
          event={eventToEdit}
          onClose={() => setEventToEdit(null)}
          onSaved={(updated) => {
            setEvents((current) => current.map((event) => event.id === updated.id ? updated : event));
            setEventToEdit(null);
          }}
        />
      )}
      {eventToDelete && status === "authenticated" && role === "Admin" && (
        <DeleteEvent
          event={eventToDelete}
          onClose={() => setEventToDelete(null)}
          onDeleted={(id) => {
            setEvents((current) => current.filter((event) => event.id !== id));
            setEventToDelete(null);
          }}
        />
      )}
      {loading && <p>Loading events, wait...</p>}
      {error && <p>Couldn't load events: {error}</p>}
      {!loading && !error && events.length === 0 && <p>No events found.</p>}
      <ul>
        {events.map((event) => (
          <li key={event.id}>
            <h2>{event.title}</h2>
            <p>
              {event.category} · {event.city} · {event.venue}
            </p>
            <p>
              {event.description}
            </p>
            <p>
              Organizer: {event.organizationName}
            </p>
            <p>
              {new Date(event.date).toLocaleString()} — {event.price} €
            </p>
            <button>Pirkti bilietą</button>
            {status === "authenticated" && role === "Admin" && (
              <>
                <button type="button" onClick={() => setEventToEdit(event)}>Edit event</button>
                <button type="button" onClick={() => setEventToDelete(event)}>Delete event</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}