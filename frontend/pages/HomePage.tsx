import Header from "../components/header";
import { useEffect, useState } from "react";
import type { EventItem } from "../types/event";
import "../index.css";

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
    <section>
      <Header />
      <h1>HomePage</h1>
      {loading && <p>Loading event, wait...</p>}
      {error && <p>Couldn't load event: {error}</p>}
      {!loading && !error && !event && <p>No event found.</p>}
      {event && <p>{event.title}</p>}
    </section>
  );
}
