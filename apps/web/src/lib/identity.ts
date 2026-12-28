import { useEffect, useState } from "react";

/**
 * Leichtgewichtige Identität im Browser: ein zufälliges Token pro Gerät/Person plus der
 * Anzeigename. Das Token berechtigt zum Bestätigen eigener Bestellungen; wer einen Termin
 * anlegt, merkt sich dessen Id, um ihn später abschließen zu können.
 */

const IDENTITY_KEY = "broetchen.identity.v1";
const MY_RUNS_KEY = "broetchen.my-runs.v1";
const MY_ORDERS_KEY = "broetchen.my-orders.v1";

export type Identity = { token: string; name: string };

const storage = (): Storage | null => {
  try {
    if (typeof window === "undefined") {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
};

export const newToken = (): string =>
  crypto.randomUUID().replace(/-/gu, "") + crypto.randomUUID().replace(/-/gu, "");

export const loadIdentity = (): Identity | null => {
  const raw = storage()?.getItem(IDENTITY_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<Identity>;
    if (typeof parsed.token !== "string" || parsed.token.length < 8) {
      return null;
    }
    return { token: parsed.token, name: typeof parsed.name === "string" ? parsed.name : "" };
  } catch {
    return null;
  }
};

export const saveIdentity = (identity: Identity): void => {
  storage()?.setItem(IDENTITY_KEY, JSON.stringify(identity));
};

/** Runs this browser's person created; only their creator may mark one picked up. */
const myRuns = (): Set<string> => {
  const raw = storage()?.getItem(MY_RUNS_KEY);
  if (!raw) {
    return new Set();
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
};

export const rememberMyRun = (runId: string): void => {
  const runs = myRuns();
  runs.add(runId);
  storage()?.setItem(MY_RUNS_KEY, JSON.stringify([...runs]));
};

export const isMyRun = (runId: string): boolean => myRuns().has(runId);

/** Bestellungen dieses Browsers; nur ihr Inhaber darf den Erhalt bestätigen. */
const myOrders = (): Set<string> => {
  const raw = storage()?.getItem(MY_ORDERS_KEY);
  if (!raw) {
    return new Set();
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return new Set(
      Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [],
    );
  } catch {
    return new Set();
  }
};

export const rememberMyOrder = (orderId: string): void => {
  const orders = myOrders();
  orders.add(orderId);
  storage()?.setItem(MY_ORDERS_KEY, JSON.stringify([...orders]));
};

export const isMyOrder = (orderId: string): boolean => myOrders().has(orderId);

/**
 * Die Identität dieses Browsers: auf dem Server `null` (kein Hydration-Konflikt), im Browser
 * die gespeicherte oder eine frische, die beim ersten Aufruf angelegt wird.
 */
export const useIdentity = (): {
  identity: Identity | null;
  setName: (name: string) => void;
} => {
  const [identity, setIdentity] = useState<Identity | null>(null);

  useEffect(() => {
    const existing = loadIdentity();
    if (existing) {
      setIdentity(existing);
      return;
    }
    const fresh: Identity = { token: newToken(), name: "" };
    saveIdentity(fresh);
    setIdentity(fresh);
  }, []);

  const setName = (name: string) => {
    setIdentity((current) => {
      if (!current) {
        return current;
      }
      const next = { ...current, name };
      saveIdentity(next);
      return next;
    });
  };

  return { identity, setName };
};
