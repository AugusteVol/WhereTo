import { useEffect, useRef, useState } from "react";
import { useAuth } from "../src/auth";
import type { Organization } from "../types/organization";

type DeleteOrganisationProps = {
    organisation: Organization;
    onClose: () => void;
    onDeleted: (id: number) => void;
};

export default function DeleteOrganisation({ organisation, onClose, onDeleted }: DeleteOrganisationProps) {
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
            const response = await authenticatedFetch(`/api/organizations/${organisation.id}`, { method: "DELETE" });
            if (response.status === 403) {
                setError("You do not have permission to delete organisations.");
                return;
            }
            if (!response.ok) {
                setError(`Could not delete the organisation. Request failed with status ${response.status}.`);
                return;
            }
            onDeleted(organisation.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error, please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="delete-organisation-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
            <h2 id="delete-organisation-title">Delete organisation?</h2>
            <p>Are you sure you want to delete "{organisation.name}"?</p>
            <button type="button" onClick={handleDelete} disabled={submitting}>
                {submitting ? "Deleting..." : "Delete"}
            </button>
            <button type="button" onClick={onClose} disabled={submitting} autoFocus>Cancel</button>
            {error && <p role="alert">{error}</p>}
        </dialog>
    );
}