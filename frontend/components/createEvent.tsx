import { useEffect, useRef, useState, type SubmitEvent } from "react";
import type { EventRequest } from "../types/event";
import { useAuth } from "../src/auth";

type CreateEventProps = {
    onClose: () => void;
};

export default function CreateEvent({ onClose }: CreateEventProps) {
    const { authenticatedFetch } = useAuth();
    const dialog = useRef<HTMLDialogElement>(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [venue, setVenue] = useState("");
    const [city, setCity] = useState("");
    const [date, setDate] = useState("");
    const [price, setPrice] = useState("");
    const [totalTickets, setTotalTickets] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const element = dialog.current;
        if (!element) return;
        element.showModal();
        return () => element.close();
    }, []);

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        const body: EventRequest = {
            title,
            category,
            description,
            venue,
            city,
            date,
            price: Number(price),
            totalTickets: Number(totalTickets),
            availableTickets: Number(totalTickets),
        };

        try {
            const response = await authenticatedFetch("/api/events", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            if (response.status === 403) {
                setError("You do not have permission to create events.");
                return;
            }
            if (!response.ok) {
                const problem = await response.json().catch(() => null);
                setError(problem?.title ?? `Request failed with status ${response.status}`);
                return;
            }

            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error, please try again.");
        } finally {
            setSubmitting(false);
        }
    }
    return (
        <dialog
            ref={dialog}
            className="event-dialog"
            aria-labelledby="create-event-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
        <h2 id="create-event-title">Create event</h2>
        <form className="event-form" onSubmit={handleSubmit}>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
            <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" rows={4} />
            <input required value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue" />
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            <input required type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} placeholder="Start date" />
            <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ticket price" />
            <input type="number" min="0" step="1" value={totalTickets} onChange={(e) => setTotalTickets(e.target.value)} placeholder="Total ticket amount" />
            <div className="event-form-actions">
                <button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create"}</button>
                <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
            </div>
            {error && <p role="alert">{error}</p>}
        </form>
        </dialog>
    );
}