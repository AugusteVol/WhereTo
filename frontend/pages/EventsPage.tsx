import { useEffect, useState } from "react";
import type { EventItem } from "../types/event";
import CreateEvent from "../components/createEvent";

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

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

  if (loading) return <p>Loading events, wait...</p>
  if (error) return <p>Couldn't load events: {error}</p>
  if(events.length == 0) return <p>No events found.</p>

  return(
    <section>
      <h1>Events</h1>
      <button onClick={() => setShowCreate(true)}>Create event</button>
      {showCreate && <CreateEvent onClose={() => setShowCreate(false)} />}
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
          </li>
        ))}
      </ul>
    </section>
  );
}