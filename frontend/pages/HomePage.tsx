import { Link } from "react-router-dom";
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

  if (loading) return <p>Loading event, wait...</p>
  if (error) return <p>Couldn't load event: {error}</p>
  if(!event) return <p>No event found.</p>

  return(
    <section>
      <Header />
      <Link to="/register" role="button">
        Register
      </Link>
      <Link to="/login" role="button">
        Login
      </Link>
      <h1>HomePage</h1>
      <p>
        {event.title}
      </p>
    </section>
  );
}
