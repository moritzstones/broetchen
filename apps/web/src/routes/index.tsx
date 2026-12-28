import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { useAppName } from "@/app-name";
import { useRootScreens } from "@/root-screens";
import type { StarterScreenProps } from "@/root-screens";
import { isPast, formatDateTime, startsSoon } from "@/lib/format";
import { notificationsQuery, readNotificationCall, runsQuery } from "@/lib/broetchen-api";
import { useIdentity } from "@/lib/identity";

const NAME_PROMPT = "Wie heißt du? Unter diesem Namen sehen die anderen deine Bestellungen.";

function NamePrompt() {
  const { setName } = useIdentity();
  const [value, setValue] = useState("");
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm text-amber-900">{NAME_PROMPT}</p>
      <div className="mt-2 flex gap-2">
        <input
          className="w-full max-w-xs rounded-lg border border-amber-300 px-3 py-2 text-sm"
          placeholder="z. B. Martina"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={80}
        />
        <button
          type="button"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          disabled={value.trim().length === 0}
          onClick={() => setName(value.trim())}
        >
          Speichern
        </button>
      </div>
    </div>
  );
}

function Notifications({ ownerToken }: { ownerToken: string }) {
  const queryClient = useQueryClient();
  const { data: notifications = [] } = useQuery(notificationsQuery(ownerToken));
  const unread = notifications.filter((notification) => !notification.read);
  const [open, setOpen] = useState(false);

  const markRead = useMutation({
    mutationFn: (notificationId: string) => readNotificationCall(notificationId, ownerToken),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", ownerToken] }),
  });

  if (notifications.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-stone-200 bg-white">
      <button
        type="button"
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="font-medium">
          Benachrichtigungen
          {unread.length > 0 && (
            <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 px-1.5 text-xs font-semibold text-white">
              {unread.length}
            </span>
          )}
        </span>
        <span className="text-sm text-stone-500">{open ? "einklappen" : "ausklappen"}</span>
      </button>
      {open && (
        <ul className="divide-y divide-stone-100 border-t border-stone-100">
          {notifications.map((notification) => (
            <li key={notification.id} className="flex items-start gap-3 px-4 py-3">
              <span className={notification.read ? "text-stone-300" : "mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500"} />
              <div className="flex-1">
                <p className={`text-sm ${notification.read ? "text-stone-500" : "text-stone-900"}`}>{notification.message}</p>
                <p className="mt-0.5 text-xs text-stone-400">{formatDateTime(notification.created_at)}</p>
              </div>
              {!notification.read && (
                <button
                  type="button"
                  className="text-xs text-amber-700 hover:underline"
                  onClick={() => markRead.mutate(notification.id)}
                >
                  gelesen
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STARTER_PATHS = {
  // i18n-exempt: a path
  file: "apps/web/src/routes/index.tsx",
  // i18n-exempt: a path
  directory: "apps/web/src/routes/",
};

/** The route's component: a capability-contributed starter screen when there is one, else the dashboard. */
function Home() {
  const appName = useAppName();
  const { screens, texts } = useRootScreens();

  if (screens.Starter) {
    const Screen = screens.Starter;
    return <Screen texts={texts} appName={appName} paths={STARTER_PATHS} />;
  }
  return <Dashboard />;
}

function Dashboard() {
  const { identity } = useIdentity();
  const { data: runs = [], isLoading } = useQuery(runsQuery());

  const upcoming = runs
    .filter((run) => !isPast(run.pickup_at) && run.status === "offen")
    .sort((a, b) => a.pickup_at.localeCompare(b.pickup_at));
  const done = runs.filter((run) => isPast(run.pickup_at) || run.status !== "offen");

  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">🥖 Ich gehe Brötchen holen</h1>
          <p className="text-sm text-stone-600">
            Ein Termin, alle bestellen mit, eine Person fährt. Weniger Fahrten, warme Brötchen für alle.
          </p>
        </div>
        <Link
          to="/new"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
        >
          Termin anlegen
        </Link>
      </header>

      {identity && identity.name.length === 0 && <NamePrompt />}
      {identity && identity.name.length > 0 && <Notifications ownerToken={identity.token} />}

      {isLoading ? (
        <p className="text-sm text-stone-500">Termine werden geladen …</p>
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-stone-500 uppercase">Kommende Termine</h2>
          {upcoming.length === 0 && (
            <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
              Noch kein Termin angelegt. Lege den ersten an, wenn du das nächste Mal fährst!
            </p>
          )}
          {upcoming.map((run) => (
            <Link
              key={run.id}
              to="/runs/$runId"
              params={{ runId: run.id }}
              className="block rounded-xl border border-stone-200 bg-white p-4 hover:border-amber-400"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{run.baker_name}</span>
                {startsSoon(run.pickup_at) && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    bald
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-stone-600">
                {formatDateTime(run.pickup_at)} · angelegt von {run.creator_name}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                {run.order_count === 1 ? "1 Bestellung" : `${run.order_count} Bestellungen`}
                {run.notes ? ` · ${run.notes}` : ""}
              </p>
            </Link>
          ))}
        </section>
      )}

      {done.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-stone-500 uppercase">Abgeschlossen</h2>
          {done.slice(0, 5).map((run) => (
            <Link
              key={run.id}
              to="/runs/$runId"
              params={{ runId: run.id }}
              className="block rounded-xl border border-stone-200 bg-stone-50 p-4 text-stone-500 hover:border-stone-300"
            >
              <div className="flex items-center justify-between">
                <span>{run.baker_name}</span>
                <span className="text-xs">{run.status === "geholt" ? "✅ geholt" : formatDateTime(run.pickup_at)}</span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}

export const Route = createFileRoute("/")({
  component: Home,
});
