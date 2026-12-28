import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { createRunCall } from "@/lib/broetchen-api";
import { useIdentity, rememberMyRun } from "@/lib/identity";

function NewRun() {
  const navigate = useNavigate();
  const { identity } = useIdentity();
  const [bakerName, setBakerName] = useState("");
  const [pickupAt, setPickupAt] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      if (!identity) {
        throw new Error("Noch nicht bereit – einen Moment bitte.");
      }
      if (identity.name.trim().length === 0) {
        throw new Error("Trage zuerst deinen Namen auf der Startseite ein.");
      }
      if (pickupAt.length === 0) {
        throw new Error("Bitte Datum und Uhrzeit wählen.");
      }
      return createRunCall({
        baker_name: bakerName.trim(),
        pickup_at: new Date(pickupAt).toISOString(),
        creator_name: identity.name.trim(),
        creator_token: identity.token,
        notes: notes.trim().length > 0 ? notes.trim() : null,
      });
    },
    onSuccess: (run) => {
      rememberMyRun(run.id);
      void navigate({ to: "/runs/$runId", params: { runId: run.id } });
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Neuen Termin anlegen</h1>
      <p className="text-sm text-stone-600">
        Du fährst das nächste Mal zum Bäcker? Lege einen Termin an – die anderen können sich dann
        anschließen und mitbestellen.
      </p>

      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          create.mutate();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-medium">
          Bäcker
          <input
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="z. B. Bäckerei Sonnenhof"
            value={bakerName}
            onChange={(event) => setBakerName(event.target.value)}
            required
            maxLength={120}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Datum und Uhrzeit der Abholung
          <input
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
            type="datetime-local"
            value={pickupAt}
            onChange={(event) => setPickupAt(event.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Notiz (optional)
          <textarea
            className="min-h-20 rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="z. B. Ich fahre sowieso um 8 Uhr vorbei."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
          />
        </label>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            disabled={create.isPending}
          >
            {create.isPending ? "Wird angelegt …" : "Termin anlegen"}
          </button>
          <a href="/" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">
            Abbrechen
          </a>
        </div>
      </form>
    </main>
  );
}

export const Route = createFileRoute("/new")({
  component: NewRun,
});
