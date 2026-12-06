import { createContext, useContext, useEffect, useState, type JSX, type ReactNode } from "react";
import { gameData } from "../../data";
import { createDefaultClient } from "./client";
import type { OptimizerClient } from "./queue";

/** undefined: no OptimizerProvider above; null: the provider has not made its client yet. */
const OptimizerContext = createContext<OptimizerClient | null | undefined>(undefined);

/**
 * Gives useOptimizerResult its client. Without a `client` prop (tests pass one, and keep it) the provider makes its
 * own in an effect and disposes it in the cleanup (plan Decision 13). Under StrictMode the effect runs, cleans up and
 * runs again: the first client is disposed before any hook sees it, and the second one is the one handed down.
 */
export function OptimizerProvider({ client, children }: { client?: OptimizerClient; children: ReactNode }): JSX.Element {
  const [own, setOwn] = useState<OptimizerClient | null>(null);
  useEffect(() => {
    if (client !== undefined) return;
    const made = createDefaultClient(gameData);
    setOwn(made);
    return () => {
      made.dispose();
      setOwn((current) => (current === made ? null : current));
    };
  }, [client]);
  return <OptimizerContext.Provider value={client ?? own}>{children}</OptimizerContext.Provider>;
}

/** The nearest provider's client: undefined outside an OptimizerProvider, null until it has made one. */
export function useOptimizerClient(): OptimizerClient | null | undefined {
  return useContext(OptimizerContext);
}
