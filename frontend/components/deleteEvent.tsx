import { useEffect, useRef, useState } from "react";
import { useAuth } from "../src/auth";
import type { EventItem } from "../types/event";

type DeleteEventProps = {
    event: EventItem;
    onClose: () => void;
    onDeleted: (id: number) => void;
};

export default function DeleteEvent({ event, onClose, onDeleted }: DeleteEventProps) {
    const { authenticatedFetch } = useAuth();
    const dialog = useRef<HTMLDialogElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const element = dialog.current;
        if (!element) return;
        element.showModal();
        return () => element.close();
    }, []);

    async function handleDelete() {
        setError(null);
        setSubmitting(true);
        try {
            const response = await authenticatedFetch(`/api/events/${event.id}`, { method: "DELETE" });
            if (response.status === 403) {
                setError("You do not have permission to delete events.");
                return;
            }
            if (response.status === 409) {
                setError("This event has tickets. Delete those tickets before deleting the event.");
                return;
            }
            if (!response.ok) {
                setError(`Could not delete the event. Request failed with status ${response.status}.`);
                return;
            }
            onDeleted(event.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error, please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="delete-event-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
            <h2 id="delete-event-title">Delete event?</h2>
            <p>Are you sure you want to delete "{event.title}"?</p>
            <button type="button" onClick={handleDelete} disabled={submitting}>
                {submitting ? "Deleting..." : "Delete"}
            </button>
            <button type="button" onClick={onClose} disabled={submitting} autoFocus>Cancel</button>
            {error && <p role="alert">{error}</p>}
        </dialog>
    );
}