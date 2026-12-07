import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Organization } from "../types/organization";
import Header from "../components/header";
import EditOrganisation from "../components/editOrganisation";
import DeleteOrganisation from "../components/deleteOrganization";
import CreateOrganisation from "../components/createOrganization";
import { useAuth } from "../src/auth";


export default function OrganisationsPage() {
  const { status, role } = useAuth();
  const [organisations, setOrganisations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [organisationToEdit, setOrganisationToEdit] = useState<Organization | null>(null);
  const [organisationToDelete, setOrganisationToDelete] = useState<Organization | null>(null);
  const isAdmin = status === "authenticated" && role === "Admin";
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    async function loadOrganisations() {
      try {
        const response = await fetch("/api/organizations");

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as Organization[];
        if (!cancelled) {
          setOrganisations(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrganisations();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="page">
      <Header />
      <h1>Organisations</h1>
      {isAdmin && <button type="button" onClick={() => setShowCreate(true)}>Create organisation</button>}
      {showCreate && isAdmin && (
        <CreateOrganisation
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            setOrganisations((current) => [...current, created]);
            setShowCreate(false);
          }}
        />
      )}
      {organisationToEdit && isAdmin && (
        <EditOrganisation
          key={organisationToEdit.id}
          organisation={organisationToEdit}
          onClose={() => setOrganisationToEdit(null)}
          onSaved={(updated) => {
            setOrganisations((current) => current.map((organisation) => organisation.id === updated.id ? updated : organisation));
            setOrganisationToEdit(null);
          }}
        />
      )}
      {organisationToDelete && isAdmin && (
        <DeleteOrganisation
          organisation={organisationToDelete}
          onClose={() => setOrganisationToDelete(null)}
          onDeleted={(id) => {
            setOrganisations((current) => current.filter((organisation) => organisation.id !== id));
            setOrganisationToDelete(null);
          }}
        />
      )}
      {loading && <p>Loading organisations, wait...</p>}
      {error && <p>Couldn't load organisations: {error}</p>}
      {!loading && !error && organisations.length === 0 && <p>No organisations found.</p>}
      <ul>
        {organisations.map((organisation) => (
          <li className="card" key={organisation.id}>
            <h2>{organisation.name}</h2>
            {organisation.description && <p>{organisation.description}</p>}
            {organisation.email && <p>Email: {organisation.email}</p>}
            {organisation.website && (
              <p>
                Website: <a href={organisation.website} target="_blank" rel="noreferrer">{organisation.website}</a>
              </p>
            )}
            <p>{organisation.isApproved ? "Approved" : "Not approved"}</p>
            <button type="button" onClick={() => navigate(`/organisations/${organisation.id}/events`)}>Their events</button>
            {isAdmin && (
              <>
                <button type="button" onClick={() => setOrganisationToEdit(organisation)}>Edit organisation</button>
                <button type="button" onClick={() => setOrganisationToDelete(organisation)}>Delete organisation</button>
              </>
            )}
            
          </li>
        ))}
      </ul>
    </main>
  );
}
