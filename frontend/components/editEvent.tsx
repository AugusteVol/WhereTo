import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useAuth } from "../src/auth";
import type { EventItem, EventRequest } from "../types/event";

type EditEventProps = {
    event: EventItem;
    onClose: () => void;
    onSaved: (event: EventItem) => void;
};

function localDateTime(value: string): string {
    const date = new Date(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 23);
}

export default function EditEvent({ event, onClose, onSaved }: EditEventProps) {
    const { authenticatedFetch } = useAuth();
    const dialog = useRef<HTMLDialogElement>(null);
    const [dateChanged, setDateChanged] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const element = dialog.current;
        if (!element) return;
        element.showModal();
        return () => element.close();
    }, []);

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setError(null);
        setSubmitting(true);

        try {
            const currentResponse = await fetch(`/api/events/${event.id}`);
            if (!currentResponse.ok) {
                setError(`Could not load the event. Request failed with status ${currentResponse.status}.`);
                return;
            }
            const current: EventItem = await currentResponse.json();
            if (!current ||
                (current.organizationId !== null && !Number.isInteger(current.organizationId)) ||
                !Number.isInteger(current.totalTickets) || current.totalTickets < 0 ||
                !Number.isInteger(current.availableTickets) || current.availableTickets < 0) {
                setError("The API returned incomplete event data. Update the backend before editing this event.");
                return;
            }
            const body: EventRequest = {
                title: String(form.get("title") ?? ""),
                category: String(form.get("category") ?? ""),
                description: String(form.get("description") ?? ""),
                venue: String(form.get("venue") ?? ""),
                city: String(form.get("city") ?? ""),
                date: dateChanged ? String(form.get("date") ?? "") : event.date,
                price: Number(form.get("price")),
                organizationId: current.organizationId,
                totalTickets: current.totalTickets,
                availableTickets: current.availableTickets,
            };
            const response = await authenticatedFetch(`/api/events/${event.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (response.status === 403) {
                setError("You do not have permission to edit events.");
                return;
            }
            if (!response.ok) {
                setError(`Could not edit the event. Request failed with status ${response.status}.`);
                return;
            }
            const updated: EventItem = await response.json();
            onSaved(updated);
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
            aria-labelledby="edit-event-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
            <h2 id="edit-event-title">Edit event</h2>
            <form className="event-form" onSubmit={handleSubmit}>
                <label>Title <input name="title" required maxLength={100} defaultValue={event.title} /></label>
                <label>Category <input name="category" required maxLength={80} defaultValue={event.category} /></label>
                <label>Description <textarea name="description" rows={4} defaultValue={event.description ?? ""} /></label>
                <label>Venue <input name="venue" required maxLength={150} defaultValue={event.venue} /></label>
                <label>City <input name="city" required maxLength={100} defaultValue={event.city} /></label>
                <label>Start date <input name="date" required type="datetime-local" step="0.001" defaultValue={localDateTime(event.date)} onChange={() => setDateChanged(true)} /></label>
                <label>Ticket price <input name="price" required type="number" min="0" max="1000" step="0.01" defaultValue={event.price} /></label>
                <div className="event-form-actions">
                    <button type="submit" disabled={submitting}>{submitting ? "Saving..." : "Save"}</button>
                    <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
                </div>
                {error && <p role="alert">{error}</p>}
            </form>
        </dialog>
    );
}