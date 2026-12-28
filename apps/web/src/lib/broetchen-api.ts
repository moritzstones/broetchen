import { queryOptions } from "@tanstack/react-query";

import { unwrap } from "@/api/unwrap";
import {
  confirmOrder,
  createRun,
  getRun,
  joinRun,
  listNotifications,
  listRuns,
  markPickedUp,
  readNotification,
} from "@/api/generated";
import type { CreateOrderIn, CreateRunIn } from "@/api/generated";

/** Alle Termine, die kommenden zuerst. */
export const runsQuery = () =>
  queryOptions({
    queryKey: ["runs"],
    queryFn: () => unwrap(listRuns({ throwOnError: true })),
    refetchInterval: 30_000,
  });

/** Ein Termin mit allen Bestellungen. */
export const runQuery = (runId: string) =>
  queryOptions({
    queryKey: ["run", runId],
    queryFn: () => unwrap(getRun({ path: { run_id: runId }, throwOnError: true })),
    refetchInterval: 30_000,
  });

/** Benachrichtigungen dieser Person. */
export const notificationsQuery = (ownerToken: string) =>
  queryOptions({
    queryKey: ["notifications", ownerToken],
    queryFn: () =>
      unwrap(listNotifications({ query: { owner_token: ownerToken }, throwOnError: true })),
    enabled: ownerToken.length >= 8,
    refetchInterval: 30_000,
  });

export const createRunCall = (body: CreateRunIn) =>
  unwrap(createRun({ body, throwOnError: true }));

export const joinRunCall = (runId: string, body: CreateOrderIn) =>
  unwrap(joinRun({ path: { run_id: runId }, body, throwOnError: true }));

export const markPickedUpCall = (runId: string, creatorToken: string) =>
  unwrap(markPickedUp({ path: { run_id: runId }, body: { creator_token: creatorToken }, throwOnError: true }));

export const confirmOrderCall = (orderId: string, ownerToken: string) =>
  unwrap(confirmOrder({ path: { order_id: orderId }, body: { owner_token: ownerToken }, throwOnError: true }));

export const readNotificationCall = (notificationId: string, ownerToken: string) =>
  unwrap(
    readNotification({
      path: { notification_id: notificationId },
      query: { owner_token: ownerToken },
      throwOnError: true,
    }),
  );
