"use client";
import { useLanguage } from "./language";
import type { Pair } from "./catalog";
export function Localized({ text }: { text: Pair }) {
  const [lang] = useLanguage();
  return text[lang];
}

export function LocalizedPrice({ amount }: { amount: string }) {
  const [lang] = useLanguage();
  return (
    <>
      {lang ? "₩" : ""}
      {amount}
      {lang ? "" : "원"}
    </>
  );
}
