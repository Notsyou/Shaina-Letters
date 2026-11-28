"use client";

import { useOptimistic, useTransition } from "react";
import { toggleReaction } from "@/app/actions";
import { REACTIONS, stickerKey } from "@/lib/constants";

export default function Reactions({ letterId, active, stickers = [] }: { letterId: number; active: string[]; stickers?: { id: number; url: string }[] }) {
  const [, start] = useTransition();
  const [on, toggle] = useOptimistic(active, (cur: string[], e: string) => (cur.includes(e) ? cur.filter((x) => x !== e) : [...cur, e]));

  const react = (e: string) =>
    start(async () => {
      toggle(e);
      await toggleReaction(letterId, e);
    });

  return (
    <>
    <div className="reactions" aria-label="React to this letter">
      {REACTIONS.map((e) => (
        <button
          key={e}
          type="button"
          className={`reaction${on.includes(e) ? " on" : ""}`}
          aria-pressed={on.includes(e)}
          onClick={() => react(e)}
        >
          {e}
        </button>
      ))}
    </div>
    {stickers.length > 0 && (
      <div className="sticker-reactions" aria-label="React with a sticker">
        {stickers.map((st) => {
          const k = stickerKey(st.id);
          return (
            <button key={k} type="button" className={`sticker-reaction${on.includes(k) ? " on" : ""}`} aria-pressed={on.includes(k)} onClick={() => react(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={st.url} alt="sticker" loading="lazy" draggable={false} />
            </button>
          );
        })}
      </div>
    )}
    </>
  );
}
