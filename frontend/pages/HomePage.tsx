import Header from "../components/header";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { EventItem } from "../types/event";
import { eventImages } from "../types/eventImages";

export default function HomePage() {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    let cancelled = false;
    async function loadEvents(){
      try{
        const randomEvent = await fetch("/api/events/random");

        if(!randomEvent.ok){
          throw new Error(`Request failed with status ${randomEvent.status}`);
        }

        const randomItem = (await randomEvent.json()) as EventItem;
        if(!cancelled){
          setEvent(randomItem);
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
    <main className="page">
      <Header />
      <h1>Find your next favorite event!</h1>
      {loading && <p>Loading event, wait...</p>}
      {error && <p>Couldn't load event: {error}</p>}
      {!loading && !error && !event && <p>No event found.</p>}
      {event && (
        <article className="card">
          {eventImages.has(event.title) && <img src={eventImages.get(event.title)} alt={event.title} />}
          <p>Picked for you</p>
          <h2>{event.title}</h2>
          <p>{event.category} · {event.city} · {event.venue}</p>
          <p>{event.description}</p>
          <p>{new Date(event.date).toLocaleString()} · {event.price} €</p>
          <Link to="/events">Explore events</Link>
        </article>
      )}
    </main>
  );
}
