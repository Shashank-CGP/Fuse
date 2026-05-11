"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  Basket,
  BasketDecision,
  Customer,
  DecisionEvent,
  Quote,
  QuoteState,
  Sentiment,
  ThresholdConfig,
  UserId,
} from "@/app/data/types";
import { SEED_BASKETS } from "@/app/data/baskets";
import { USERS } from "@/app/data/users";

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

type WorkingEntry = {
  user: UserId;
  customerId: string;
  basketId: string;
  /** ms since epoch — used for staleness */
  at: number;
};

type Toast = { id: string; tone: "info" | "success" | "warn" | "error"; message: string };

type AppState = {
  baskets: Basket[];
  threshold: ThresholdConfig;
  /** Map of "basketId:customerId" → list of working users */
  presence: WorkingEntry[];
  /** The currently-active local user (switchable in the top nav) */
  currentUser: UserId;
  toasts: Toast[];
};

type AppContextValue = AppState & {
  switchUser: (id: UserId) => void;
  setQuoteState: (basketId: string, customerId: string, quoteId: string, state: QuoteState) => void;
  setSiteSentiment: (basketId: string, customerId: string, siteId: string, sentiment: Sentiment) => void;
  decideBasket: (basketId: string, decision: BasketDecision["status"], note?: string) => void;
  delegateCustomer: (basketId: string, customerId: string, to: UserId, note?: string) => void;
  setWorking: (basketId: string, customerId: string | null) => void;
  setThreshold: (value: number, percentOfCreditLimit: number) => void;
  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const CHANNEL_NAME = "fuse-credit-channel";
const PRESENCE_TTL_MS = 5_000;
const STORAGE_KEY_THRESHOLD = "fuse:threshold";

type WireMessage =
  | { kind: "presence"; entry: WorkingEntry }
  | { kind: "presence-clear"; user: UserId }
  | { kind: "basket-decision"; basketId: string; decision: BasketDecision; event: DecisionEvent }
  | { kind: "quote-state"; basketId: string; customerId: string; quoteId: string; state: QuoteState; event: DecisionEvent }
  | { kind: "site-sentiment"; basketId: string; customerId: string; siteId: string; sentiment: Sentiment; event: DecisionEvent }
  | { kind: "delegate"; basketId: string; customerId: string; to: UserId; event: DecisionEvent }
  | { kind: "threshold"; value: number; percentOfCreditLimit: number; user: UserId; oldValue: number; newValue: number; ts: string };

/* -------------------------------------------------------------------------- */
/* Provider                                                                    */
/* -------------------------------------------------------------------------- */

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [baskets, setBaskets] = useState<Basket[]>(() => structuredClone(SEED_BASKETS));
  const [presence, setPresence] = useState<WorkingEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<UserId>("emma");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [threshold, setThresholdState] = useState<ThresholdConfig>({
    value: 50_000,
    percentOfCreditLimit: 80,
    log: [],
  });

  const channelRef = useRef<BroadcastChannel | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastWorkingRef = useRef<{ basketId: string; customerId: string } | null>(null);

  /* ----------------------- BroadcastChannel wiring ----------------------- */
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof BroadcastChannel === "undefined") return; // graceful fallback
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;
    ch.onmessage = (e: MessageEvent<WireMessage>) => {
      const msg = e.data;
      switch (msg.kind) {
        case "presence":
          setPresence((prev) => {
            const filtered = prev.filter(
              (p) => !(p.user === msg.entry.user),
            );
            return [...filtered, msg.entry];
          });
          break;
        case "presence-clear":
          setPresence((prev) => prev.filter((p) => p.user !== msg.user));
          break;
        case "basket-decision":
          setBaskets((prev) =>
            prev.map((b) =>
              b.id === msg.basketId
                ? {
                    ...b,
                    decision: msg.decision,
                    owner: msg.decision.by,
                    status: msg.decision.status === "accepted" || msg.decision.status === "rejected" ? "completed" : b.status,
                    history: [...b.history, msg.event],
                  }
                : b,
            ),
          );
          break;
        case "quote-state":
          setBaskets((prev) => applyQuoteState(prev, msg.basketId, msg.customerId, msg.quoteId, msg.state, msg.event));
          break;
        case "site-sentiment":
          setBaskets((prev) => applySiteSentiment(prev, msg.basketId, msg.customerId, msg.siteId, msg.sentiment, msg.event));
          break;
        case "delegate":
          setBaskets((prev) =>
            prev.map((b) =>
              b.id === msg.basketId
                ? {
                    ...b,
                    customers: b.customers.map((c) =>
                      c.id === msg.customerId ? { ...c, assignedTo: msg.to } : c,
                    ),
                    history: [...b.history, msg.event],
                  }
                : b,
            ),
          );
          break;
        case "threshold":
          setThresholdState((t) => ({
            value: msg.value,
            percentOfCreditLimit: msg.percentOfCreditLimit,
            log: [
              ...t.log,
              {
                user: msg.user,
                oldValue: msg.oldValue,
                newValue: msg.newValue,
                timestamp: msg.ts,
              },
            ],
          }));
          break;
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  /* ---------------- Threshold persistence (localStorage) --------------- */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem(STORAGE_KEY_THRESHOLD);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as ThresholdConfig;
      setThresholdState(parsed);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY_THRESHOLD, JSON.stringify(threshold));
  }, [threshold]);

  /* ------------------- Presence staleness sweeper ---------------------- */
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();
      setPresence((prev) => prev.filter((p) => now - p.at < PRESENCE_TTL_MS + 500));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  /* ------------------------- Action implementations -------------------- */

  const broadcast = useCallback((msg: WireMessage) => {
    channelRef.current?.postMessage(msg);
  }, []);

  const switchUser = useCallback((id: UserId) => {
    setCurrentUser(id);
  }, []);

  const setQuoteState = useCallback(
    (basketId: string, customerId: string, quoteId: string, state: QuoteState) => {
      const event: DecisionEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        user: currentUser,
        action: `Set ${quoteId} to ${labelForState(state)}`,
        scope: "quote",
        scopeRef: quoteId,
      };
      setBaskets((prev) => applyQuoteState(prev, basketId, customerId, quoteId, state, event));
      broadcast({ kind: "quote-state", basketId, customerId, quoteId, state, event });
    },
    [currentUser, broadcast],
  );

  const setSiteSentiment = useCallback(
    (basketId: string, customerId: string, siteId: string, sentiment: Sentiment) => {
      const event: DecisionEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        user: currentUser,
        action: `Updated site ${siteId} sentiment to ${labelForSentiment(sentiment)}`,
        scope: "customer",
        scopeRef: customerId,
      };
      setBaskets((prev) => applySiteSentiment(prev, basketId, customerId, siteId, sentiment, event));
      broadcast({ kind: "site-sentiment", basketId, customerId, siteId, sentiment, event });
    },
    [currentUser, broadcast],
  );

  const decideBasket = useCallback(
    (basketId: string, status: BasketDecision["status"], note?: string) => {
      const decision: BasketDecision = {
        status,
        by: currentUser,
        at: new Date().toISOString(),
        note,
      };
      const event: DecisionEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: decision.at,
        user: currentUser,
        action: `${labelForDecision(status)} basket`,
        scope: "basket",
        note,
      };
      setBaskets((prev) =>
        prev.map((b) =>
          b.id === basketId
            ? {
                ...b,
                decision,
                owner: currentUser,
                status: status === "accepted" || status === "rejected" ? "completed" : b.status,
                history: [...b.history, event],
              }
            : b,
        ),
      );
      broadcast({ kind: "basket-decision", basketId, decision, event });
    },
    [currentUser, broadcast],
  );

  const delegateCustomer = useCallback(
    (basketId: string, customerId: string, to: UserId, note?: string) => {
      const event: DecisionEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        user: currentUser,
        action: `Delegated customer to ${USERS[to].name}`,
        scope: "customer",
        scopeRef: customerId,
        note,
      };
      setBaskets((prev) =>
        prev.map((b) =>
          b.id === basketId
            ? {
                ...b,
                customers: b.customers.map((c) =>
                  c.id === customerId ? { ...c, assignedTo: to } : c,
                ),
                history: [...b.history, event],
              }
            : b,
        ),
      );
      broadcast({ kind: "delegate", basketId, customerId, to, event });
    },
    [currentUser, broadcast],
  );

  const setWorking = useCallback(
    (basketId: string, customerId: string | null) => {
      // Clear previous
      const prev = lastWorkingRef.current;
      if (prev && (prev.basketId !== basketId || prev.customerId !== customerId)) {
        broadcast({ kind: "presence-clear", user: currentUser });
        setPresence((p) => p.filter((x) => x.user !== currentUser));
      }
      if (customerId) {
        const entry: WorkingEntry = {
          user: currentUser,
          customerId,
          basketId,
          at: Date.now(),
        };
        setPresence((p) => [...p.filter((x) => x.user !== currentUser), entry]);
        broadcast({ kind: "presence", entry });
        lastWorkingRef.current = { basketId, customerId };
      } else {
        broadcast({ kind: "presence-clear", user: currentUser });
        setPresence((p) => p.filter((x) => x.user !== currentUser));
        lastWorkingRef.current = null;
      }
    },
    [currentUser, broadcast],
  );

  // Heartbeat: while working on something, refresh `at` every 2s so other tabs see live presence
  useEffect(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    heartbeatRef.current = setInterval(() => {
      const w = lastWorkingRef.current;
      if (!w) return;
      const entry: WorkingEntry = {
        user: currentUser,
        customerId: w.customerId,
        basketId: w.basketId,
        at: Date.now(),
      };
      setPresence((p) => [...p.filter((x) => x.user !== currentUser), entry]);
      broadcast({ kind: "presence", entry });
    }, 2000);
    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [currentUser, broadcast]);

  // On user switch, drop any stale presence under the previous identity
  useEffect(() => {
    return () => {
      lastWorkingRef.current = null;
    };
  }, [currentUser]);

  const setThreshold = useCallback(
    (value: number, percentOfCreditLimit: number) => {
      setThresholdState((t) => {
        const oldValue = t.value;
        const ts = new Date().toISOString();
        const next: ThresholdConfig = {
          value,
          percentOfCreditLimit,
          log: [
            ...t.log,
            { user: currentUser, oldValue, newValue: value, timestamp: ts },
          ],
        };
        broadcast({
          kind: "threshold",
          value,
          percentOfCreditLimit,
          user: currentUser,
          oldValue,
          newValue: value,
          ts,
        });
        return next;
      });
    },
    [currentUser, broadcast],
  );

  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      baskets,
      threshold,
      presence,
      currentUser,
      toasts,
      switchUser,
      setQuoteState,
      setSiteSentiment,
      decideBasket,
      delegateCustomer,
      setWorking,
      setThreshold,
      pushToast,
      dismissToast,
    }),
    [
      baskets,
      threshold,
      presence,
      currentUser,
      toasts,
      switchUser,
      setQuoteState,
      setSiteSentiment,
      decideBasket,
      delegateCustomer,
      setWorking,
      setThreshold,
      pushToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/* -------------------------------------------------------------------------- */
/* Hooks                                                                       */
/* -------------------------------------------------------------------------- */

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

export function useBasket(basketId: string): Basket | undefined {
  const { baskets } = useApp();
  return baskets.find((b) => b.id === basketId);
}

export function useCustomer(basketId: string, customerId: string): { basket?: Basket; customer?: Customer } {
  const basket = useBasket(basketId);
  return { basket, customer: basket?.customers.find((c) => c.id === customerId) };
}

/* -------------------------------------------------------------------------- */
/* Pure helpers                                                                */
/* -------------------------------------------------------------------------- */

function applyQuoteState(
  baskets: Basket[],
  basketId: string,
  customerId: string,
  quoteId: string,
  state: QuoteState,
  event: DecisionEvent,
): Basket[] {
  return baskets.map((b) =>
    b.id === basketId
      ? {
          ...b,
          customers: b.customers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  quotes: c.quotes.map((q: Quote) => (q.id === quoteId ? { ...q, state } : q)),
                }
              : c,
          ),
          history: [...b.history, event],
        }
      : b,
  );
}

function applySiteSentiment(
  baskets: Basket[],
  basketId: string,
  customerId: string,
  siteId: string,
  sentiment: Sentiment,
  event: DecisionEvent,
): Basket[] {
  return baskets.map((b) =>
    b.id === basketId
      ? {
          ...b,
          customers: b.customers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  sites: c.sites.map((s) => (s.id === siteId ? { ...s, sentiment } : s)),
                }
              : c,
          ),
          history: [...b.history, event],
        }
      : b,
  );
}

function labelForSentiment(s: Sentiment): string {
  return s === "positive" ? "Happy" : s === "neutral" ? "Neutral" : "Unhappy";
}

function labelForState(s: QuoteState): string {
  switch (s) {
    case "todo":
      return "To Do";
    case "happy":
      return "Happy";
    case "neutral":
      return "Neutral";
    case "unhappy":
      return "Unhappy";
    case "insurance_pending":
      return "Insurance Pending";
    case "escalated":
      return "Escalated";
  }
}

function labelForDecision(s: BasketDecision["status"]): string {
  switch (s) {
    case "accepted":
      return "Accepted";
    case "rejected":
      return "Rejected";
    case "escalated":
      return "Escalated";
  }
}
