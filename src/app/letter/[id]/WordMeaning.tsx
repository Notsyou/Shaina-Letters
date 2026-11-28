"use client";

import { useEffect, useRef, useState } from "react";

type Sense = { pos: string; defs: string[] };
type Entry = { phonetic?: string; senses: Sense[] };
type Pop = { x: number; top: number; bottom: number; word: string; own?: string; entry?: Entry | null; loading?: boolean };

// One word = one request, straight from her browser to the free dictionary (no load on our server).
const cache = new Map<string, Promise<Entry | null>>();
function lookup(word: string): Promise<Entry | null> {
  const key = word.toLowerCase();
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`)
        .then(async (r) => {
          if (!r.ok) return null;
          const data = (await r.json()) as { phonetic?: string; phonetics?: { text?: string }[]; meanings?: { partOfSpeech: string; definitions: { definition: string }[] }[] }[];
          const senses: Sense[] = [];
          let phonetic: string | undefined;
          for (const e of data) {
            phonetic ??= e.phonetic || e.phonetics?.find((p) => p.text)?.text;
            for (const m of e.meanings ?? []) {
              if (senses.length >= 3) break;
              senses.push({ pos: m.partOfSpeech, defs: m.definitions.slice(0, 2).map((d) => d.definition) });
            }
          }
          return senses.length ? { phonetic, senses } : null;
        })
        .catch(() => null),
    );
  }
  return cache.get(key)!;
}

const WORD = /^\p{L}[\p{L}'’-]{0,39}$/u;

/** Tap a word that has the writer's own meaning, or hold (phone) / double-click (computer) any word to look it up. */
export default function WordMeaning() {
  const anchor = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pop, setPop] = useState<Pop | null>(null);

  useEffect(() => {
    const body = anchor.current?.closest("article")?.querySelector<HTMLElement>(".letter-body");
    if (!body) return;
    let seq = 0;

    const place = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom });

    const showOwn = (el: HTMLElement, rect: DOMRect) =>
      setPop({ ...place(rect), word: el.textContent?.trim() ?? "", own: el.dataset.meaning ?? "" });

    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-meaning]");
      if (el && body.contains(el)) showOwn(el, el.getBoundingClientRect());
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    const onSelection = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const sel = document.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        if (!body.contains(range.commonAncestorContainer)) return;
        const word = sel.toString().trim().replace(/[.,!?;:"“”()]+$/u, "");
        if (!WORD.test(word)) return;
        const rect = range.getBoundingClientRect();
        const start = range.startContainer instanceof HTMLElement ? range.startContainer : range.startContainer.parentElement;
        const own = start?.closest<HTMLElement>("[data-meaning]");
        if (own && body.contains(own)) return showOwn(own, rect);
        const mine = ++seq;
        setPop({ ...place(rect), word, loading: true });
        lookup(word).then((entry) => {
          if (mine === seq) setPop((p) => (p && p.word === word ? { ...p, entry, loading: false } : p));
        });
      }, 350);
    };

    const close = (e: Event) => {
      if (popRef.current?.contains(e.target as Node)) return;
      if ((e.target as HTMLElement).closest?.("[data-meaning]")) return;
      setPop(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    const onScroll = () => setPop(null);

    body.addEventListener("click", onClick);
    document.addEventListener("selectionchange", onSelection);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      body.removeEventListener("click", onClick);
      document.removeEventListener("selectionchange", onSelection);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Keep the card on screen: below the word, or above it if there's no room.
  const style = (() => {
    if (!pop) return undefined;
    const w = Math.min(320, window.innerWidth - 24);
    const left = Math.max(12, Math.min(pop.x - w / 2, window.innerWidth - w - 12));
    const below = window.innerHeight - pop.bottom > 220;
    return below ? { left, width: w, top: pop.bottom + 10 } : { left, width: w, bottom: window.innerHeight - pop.top + 10 };
  })();

  return (
    <>
      <span ref={anchor} hidden />
      {pop && (
        <div className="word-pop" ref={popRef} style={style} role="dialog" aria-label={`Meaning of ${pop.word}`}>
          <button type="button" className="word-pop-close" aria-label="Close" onClick={() => setPop(null)}>×</button>
          <div className="word-pop-word">
            {pop.word}
            {pop.entry?.phonetic && <span className="word-pop-phon">{pop.entry.phonetic}</span>}
          </div>
          {pop.own !== undefined ? (
            <p className="word-pop-own">{pop.own}</p>
          ) : pop.loading ? (
            <p className="word-pop-note">Looking it up…</p>
          ) : pop.entry ? (
            <ol className="word-pop-senses">
              {pop.entry.senses.map((s, i) => (
                <li key={i}>
                  <em>{s.pos}</em> {s.defs.join(" · ")}
                </li>
              ))}
            </ol>
          ) : (
            <p className="word-pop-note">Wala sa dictionary &apos;to po</p>
          )}
        </div>
      )}
    </>
  );
}
