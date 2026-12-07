import { useEffect, useRef, useState } from "react";
import { useAuth } from "../src/auth";
import type { Ticket } from "../types/ticket";

type DeleteTicketProps = {
    ticket: Ticket;
    onClose: () => void;
    onDeleted: (id: number) => void;
};

export default function DeleteTicket({ ticket, onClose, onDeleted }: DeleteTicketProps) {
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
            const response = await authenticatedFetch(`/api/tickets/${ticket.id}`, { method: "DELETE" });
            if (response.status === 403) {
                setError("You do not have permission to delete this ticket.");
                return;
            }
            if (response.status === 404) {
                setError("This ticket no longer exists.");
                return;
            }
            if (!response.ok) {
                setError(`Could not delete the ticket. Request failed with status ${response.status}.`);
                return;
            }
            onDeleted(ticket.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error, please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="delete-ticket-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
            <h2 id="delete-ticket-title">Delete ticket?</h2>
            <p>Are you sure you want to delete your ticket for "{ticket.eventTitle}"?</p>
            <button type="button" onClick={handleDelete} disabled={submitting}>
                {submitting ? "Deleting..." : "Delete"}
            </button>
            <button type="button" onClick={onClose} disabled={submitting} autoFocus>Cancel</button>
            {error && <p role="alert">{error}</p>}
        </dialog>
    );
}