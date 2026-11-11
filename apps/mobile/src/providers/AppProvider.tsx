import { BookStore, createDemoBook } from "@movesbook/data";
import { DesignProvider } from "@movesbook/design";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Book } from "@movesbook/core";
import { asyncStorageAdapter } from "../lib/storage";

interface BookContextValue {
  book: Book;
  store: BookStore;
  ready: boolean;
}

const BookContext = createContext<BookContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<BookStore | null>(null);
  if (!storeRef.current) storeRef.current = new BookStore(asyncStorageAdapter);
  const store = storeRef.current;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void store.hydrate().finally(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [store]);

  const book = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  const settings = useMemo(
    () => ({
      mode: book.settings.themeMode,
      accent: book.settings.accent,
      reduceMotion: book.settings.reduceMotion ?? false,
      haptics: book.settings.haptics,
    }),
    [
      book.settings.themeMode,
      book.settings.accent,
      book.settings.reduceMotion,
      book.settings.haptics,
    ],
  );

  const value = useMemo<BookContextValue>(() => ({ book, store, ready }), [book, store, ready]);

  return (
    <BookContext.Provider value={value}>
      <DesignProvider settings={settings}>{children}</DesignProvider>
    </BookContext.Provider>
  );
}

export function useBook(): BookContextValue {
  const value = useContext(BookContext);
  if (!value) throw new Error("useBook must be used inside AppProvider");
  return value;
}

/** Demo data is an explicit action, never a first-run surprise. */
export function loadSampleBook(store: BookStore) {
  const demo = createDemoBook();
  store.replaceBook({ ...demo, settings: { ...demo.settings, onboarded: true } });
}
