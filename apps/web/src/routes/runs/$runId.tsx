import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { confirmOrderCall, joinRunCall, markPickedUpCall, runQuery } from "@/lib/broetchen-api";
import { formatDateTime, isPast, startsSoon } from "@/lib/format";
import { isMyOrder, isMyRun, rememberMyOrder, useIdentity } from "@/lib/identity";

function JoinForm({ runId, suggestedName }: { runId: string; suggestedName: string }) {
  const queryClient = useQueryClient();
  const { identity } = useIdentity();
  const [name, setName] = useState(suggestedName);
  const [items, setItems] = useState("");
  const [error, setError] = useState<string | null>(null);

  const join = useMutation({
    mutationFn: async () => {
      if (!identity) {
        throw new Error("Noch nicht bereit – einen Moment bitte.");
      }
      return joinRunCall(runId, {
        person_name: name.trim(),
        items: items.trim(),
        owner_token: identity.token,
      });
    },
    onSuccess: (order) => {
      rememberMyOrder(order.id);
      setItems("");
      void queryClient.invalidateQueries({ queryKey: ["run", runId] });
      void queryClient.invalidateQueries({ queryKey: ["runs"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        join.mutate();
      }}
    >
      <h3 className="font-medium">Mitbestellen</h3>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Dein Name
        <input
          className="rounded-lg border border-amber-300 px-3 py-2 text-sm"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={80}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Was soll mitgebracht werden?
        <textarea
          className="min-h-16 rounded-lg border border-amber-300 px-3 py-2 text-sm"
          placeholder="z. B. 3 normale Brötchen, 2 Sesambrötchen"
          value={items}
          onChange={(event) => setItems(event.target.value)}
          required
          maxLength={300}
        />
      </label>
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        className="self-start rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
        disabled={join.isPending}
      >
        {join.isPending ? "Wird bestellt …" : "Mitbestellen"}
      </button>
    </form>
  );
}

function RunDetail() {
  const { runId } = Route.useParams();
  const { identity } = useIdentity();
  const queryClient = useQueryClient();
  const { data: run, isLoading, error } = useQuery(runQuery(runId));
  const [actionError, setActionError] = useState<string | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["run", runId] });
    void queryClient.invalidateQueries({ queryKey: ["runs"] });
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markPickedUp = useMutation({
    mutationFn: () => markPickedUpCall(runId, identity?.token ?? ""),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const confirm = useMutation({
    mutationFn: (orderId: string) => confirmOrderCall(orderId, identity?.token ?? ""),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (err: Error) => setActionError(err.message),
  });

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl p-6 text-sm text-stone-500">Termin wird geladen …</main>
    );
  }

  if (error || !run) {
    return (
      <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
        <p className="text-sm text-red-700">Termin nicht gefunden.</p>
        <Link to="/" className="text-sm text-amber-700 hover:underline">
          ← Zur Übersicht
        </Link>
      </main>
    );
  }

  const creator = identity !== null && isMyRun(run.id);
  const pickedUp = run.status === "geholt";
  const myOrders = run.orders.filter((order) => isMyOrder(order.id));
  const myUnconfirmed = myOrders.filter((order) => !order.confirmed);

  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-col gap-6 p-6">
      <Link to="/" className="text-sm text-amber-700 hover:underline">
        ← Zur Übersicht
      </Link>

      <header>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">{run.baker_name}</h1>
          {pickedUp ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
              geholt
            </span>
          ) : startsSoon(run.pickup_at) ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">bald</span>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-stone-600">
          {formatDateTime(run.pickup_at)} · angelegt von {run.creator_name}
        </p>
        {run.notes && <p className="mt-1 text-sm text-stone-500">{run.notes}</p>}
      </header>

      {creator && !pickedUp && (
        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <h3 className="font-medium">Du fährst diesen Termin</h3>
          <p className="mt-1 text-sm text-stone-600">
            Wenn du die Brötchen geholt hast, markiere den Termin hier – alle Mitbesteller werden
            benachrichtigt und bestätigen dann ihren Erhalt.
          </p>
          <button
            type="button"
            className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
            disabled={markPickedUp.isPending || run.orders.length === 0}
            onClick={() => markPickedUp.mutate()}
          >
            {markPickedUp.isPending ? "Wird gespeichert …" : "Brötchen geholt ✅"}
          </button>
          {run.orders.length === 0 && (
            <p className="mt-2 text-xs text-stone-500">Noch keine Mitbestellungen.</p>
          )}
        </section>
      )}

      {!pickedUp && run.status === "offen" && !isPast(run.pickup_at) && (
        <JoinForm runId={run.id} suggestedName={identity?.name ?? ""} />
      )}

      {myUnconfirmed.length > 0 && (
        <section className="rounded-xl border border-green-200 bg-green-50 p-4">
          <h3 className="font-medium text-green-900">Deine Brötchen sind da!</h3>
          <p className="mt-1 text-sm text-green-800">
            Bitte bestätige, dass du deine Bestellung erhalten hast.
          </p>
          {myUnconfirmed.map((order) => (
            <button
              key={order.id}
              type="button"
              className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
              disabled={confirm.isPending}
              onClick={() => confirm.mutate(order.id)}
            >
              Erhalt bestätigen
            </button>
          ))}
        </section>
      )}

      {actionError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold tracking-wide text-stone-500 uppercase">
          Bestellliste ({run.orders.length})
        </h2>
        {run.orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
            Noch niemand hat mitbestellt.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
            {run.orders.map((order) => (
              <li key={order.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{order.person_name}</p>
                  <p className="text-sm text-stone-600">{order.items}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    order.confirmed
                      ? "bg-green-100 text-green-800"
                      : pickedUp
                        ? "bg-stone-100 text-stone-500"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {order.confirmed ? "✓ erhalten" : pickedUp ? "Bestätigung ausstehend" : "bestellt"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export const Route = createFileRoute("/runs/$runId")({
  component: RunDetail,
});
