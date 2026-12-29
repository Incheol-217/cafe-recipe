"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { browserAuth } from "../lib/auth/browser";
import { hasPasswordLogin, isMember } from "../lib/auth/config";

type Session = {
  memberId: string;
  page: number;
  setPage: (value: number) => void;
};
const Context = createContext<Session | null>(null);
export function useCatalogSession() {
  const value = useContext(Context);
  if (!value) throw Error("Missing catalog session");
  return value;
}
export function CatalogSession({
  initialMemberId,
  children,
}: {
  initialMemberId: string;
  children: ReactNode;
}) {
  const [memberId, setMemberId] = useState(initialMemberId);
  const [page, setPage] = useState(1);
  useEffect(() => {
    let generation = 0;
    const auth = browserAuth();
    const { data } = auth.onAuthStateChange((_event, session) => {
      const current = ++generation;
      if (!session || !isMember(session.user)) {
        setMemberId("");
        return;
      }
      void auth
        .getClaims(session.access_token)
        .then(({ data }) => {
          if (current === generation)
            setMemberId(
              hasPasswordLogin(data?.claims.amr) ? session.user.id : "",
            );
        })
        .catch(() => {
          if (current === generation) setMemberId("");
        });
    });
    return () => {
      generation++;
      data.subscription.unsubscribe();
    };
  }, []);

  return (
    <Context.Provider value={{ memberId, page, setPage }}>
      {children}
    </Context.Provider>
  );
}
