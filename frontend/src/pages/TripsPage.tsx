import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../lib/api";
import { TripSummary, daysBetween, formatDate } from "../lib/trips";

type TripCardProps = {
  trip: TripSummary;
  deleting: boolean;
  onDelete: (trip: TripSummary) => void;
};

const TripCard: React.FC<TripCardProps> = ({ trip, deleting, onDelete }) => {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="bg-white rounded-md shadow-md shadow-slate-900/10 hover:shadow-lg transition-shadow duration-150 flex flex-col">
      <Link to={`/trips/${trip.id}`} className="block p-5 pb-3 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-yellow-700">{trip.destination}</p>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 ${
              trip.status === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
            }`}
          >
            {trip.status === "approved" ? "✓ Approved" : "Draft"}
          </span>
        </div>
        <h3 className="text-lg font-bold text-slate-900 mt-1">{trip.title}</h3>
        <p className="text-sm text-slate-500 mt-1">
          {formatDate(trip.startDate)} – {formatDate(trip.endDate, { month: "short", day: "numeric", year: "numeric" })} ·{" "}
          {daysBetween(trip.startDate, trip.endDate)} days
        </p>
      </Link>

      <div className="flex items-center justify-end gap-2 px-5 pb-4 text-xs">
        {confirming ? (
          <>
            <span className="text-slate-600 mr-auto">Delete this trip for good?</span>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="px-3 py-1.5 rounded-md font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onDelete(trip)}
              disabled={deleting}
              className="px-3 py-1.5 rounded-md font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="px-3 py-1.5 rounded-md font-medium text-slate-500 hover:text-red-600 hover:bg-red-50"
          >
            🗑 Delete
          </button>
        )}
      </div>
    </div>
  );
};

type TripSectionProps = {
  title: string;
  subtitle: string;
  trips: TripSummary[];
  deletingId: string | null;
  onDelete: (trip: TripSummary) => void;
};

const TripSection: React.FC<TripSectionProps> = ({ title, subtitle, trips, deletingId, onDelete }) => (
  <section className="mb-10">
    <h2 className="text-xl font-bold text-slate-900">
      {title} <span className="text-slate-400 font-medium">({trips.length})</span>
    </h2>
    <p className="text-sm text-slate-500 mb-4">{subtitle}</p>
    {trips.length === 0 ? (
      <p className="text-sm text-slate-400">None yet.</p>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2">
        {trips.map((trip) => (
          <TripCard key={trip.id} trip={trip} deleting={deletingId === trip.id} onDelete={onDelete} />
        ))}
      </div>
    )}
  </section>
);

const TripsPage: React.FC = () => {
  const api = useApi();
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [error, setError] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<TripSummary[]>("/api/trips")
      .then((res) => !cancelled && setTrips(res.data))
      .catch((err) => {
        console.error("Failed to load trips:", err);
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const handleDelete = async (trip: TripSummary) => {
    setDeletingId(trip.id);
    setDeleteError(null);
    try {
      await api.delete(`/api/trips/${trip.id}`);
      setTrips((current) => current?.filter((t) => t.id !== trip.id) ?? null);
    } catch (err) {
      console.error("Failed to delete trip:", err);
      setDeleteError(`Couldn't delete "${trip.title}". Please try again.`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="px-4 md:px-12 py-10 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-900">My trips</h1>
        <Link
          to="/trips/new"
          className="bg-indigo-800 text-white text-sm font-semibold px-5 py-2.5 rounded-md shadow-md shadow-indigo-600/30 hover:shadow-lg transition-all duration-150"
        >
          + New trip
        </Link>
      </div>

      {deleteError && <p className="text-sm text-red-600 mb-4">{deleteError}</p>}
      {error && <p className="text-slate-600">We couldn't load your trips. Please refresh to try again.</p>}
      {!error && trips === null && <p className="text-slate-600">Loading your trips…</p>}
      {trips?.length === 0 && (
        <div className="text-center py-16 bg-white rounded-md shadow-md shadow-slate-900/10">
          <p className="text-slate-600 mb-4">You haven't planned any trips yet.</p>
          <Link to="/trips/new" className="font-semibold text-indigo-800 hover:underline">
            Plan your first trip →
          </Link>
        </div>
      )}

      {trips && trips.length > 0 && (
        <>
          <TripSection
            title="Approved trips"
            subtitle="Locked in and ready to go."
            trips={trips.filter((t) => t.status === "approved")}
            deletingId={deletingId}
            onDelete={handleDelete}
          />
          <TripSection
            title="Draft trips"
            subtitle="Still planning. Open one to edit it with AI or approve it."
            trips={trips.filter((t) => t.status === "draft")}
            deletingId={deletingId}
            onDelete={handleDelete}
          />
        </>
      )}
    </div>
  );
};

export default TripsPage;
