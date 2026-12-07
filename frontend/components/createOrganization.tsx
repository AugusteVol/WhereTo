import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useAuth } from "../src/auth";
import type { Organization, OrganizationRequest } from "../types/organization";

type CreateOrganisationProps = {
    onClose: () => void;
    onCreated: (organisation: Organization) => void;
};

export default function CreateOrganisation({ onClose, onCreated }: CreateOrganisationProps) {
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

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setError(null);
        setSubmitting(true);

        const body: OrganizationRequest = {
            name: String(form.get("name") ?? ""),
            description: String(form.get("description") ?? ""),
            email: String(form.get("email") ?? ""),
            website: String(form.get("website") ?? ""),
            isApproved: form.get("isApproved") === "on",
        };

        try {
            const response = await authenticatedFetch("/api/organizations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (response.status === 403) {
                setError("You do not have permission to create organisations.");
                return;
            }
            if (!response.ok) {
                setError(`Could not create the organisation. Request failed with status ${response.status}.`);
                return;
            }
            const created: Organization = await response.json();
            onCreated(created);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error, please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="create-organisation-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!submitting) onClose();
            }}
        >
            <h2 id="create-organisation-title">Create organisation</h2>
            <form onSubmit={handleSubmit}>
                <label>Name <input name="name" required maxLength={150} /></label>
                <label>Description <input name="description" /></label>
                <label>Email <input name="email" type="email" /></label>
                <label>Website <input name="website" type="url" /></label>
                <label><input name="isApproved" type="checkbox" /> Approved</label>
                <div>
                    <button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create"}</button>
                    <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
                </div>
                {error && <p role="alert">{error}</p>}
            </form>
        </dialog>
    );
}
