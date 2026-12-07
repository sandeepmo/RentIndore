import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY = "rentindore_compare";
const CompareContext = createContext(null);

function readStored() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.slice(0, 3) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [ids, setIds] = useState(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      /* storage unavailable */
    }
  }, [ids]);

  const toggle = useCallback((id) => {
    let result = "added";
    setIds((current) => {
      if (current.includes(id)) {
        result = "removed";
        return current.filter((x) => x !== id);
      }
      if (current.length >= 3) {
        result = "full";
        return current;
      }
      result = "added";
      return [...current, id];
    });
    return result;
  }, []);

  const remove = useCallback((id) => setIds((current) => current.filter((x) => x !== id)), []);
  const clear = useCallback(() => setIds([]), []);
  const isCompared = useCallback((id) => ids.includes(id), [ids]);

  const value = useMemo(() => ({ ids, toggle, remove, clear, isCompared }), [ids, toggle, remove, clear, isCompared]);
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside CompareProvider");
  return ctx;
}
