// Her usual emojis first (in her order), then the original ones she has already used on letters.
export const REACTIONS = ["😆", "🥰", "😍", "😭", "🫶", "🤍", "💓", "💗", "💖", "🤭", "😋", "😱", "❤️", "🥹", "😘"];
/** A sticker reaction is stored in reactions.emoji as "sticker:<id>". */
export const stickerKey = (id: number) => `sticker:${id}`;
export function stickerIdOf(key: string): number | null {
  const m = /^sticker:(\d{1,9})$/.exec(key);
  return m ? Number(m[1]) : null;
}

export const SITE_TITLE = "Shai's Letters 🫶🤍";

/** Wax-seal stamps the writer can pick per letter. `id` is what's stored in the database. */
export const SEALS = [
  { id: "S", glyph: "S", label: "Classic S" },
  { id: "heart", glyph: "♥", label: "Heart" },
  { id: "paw", glyph: "🐾", label: "Misty's paw" },
  { id: "dolphin", glyph: "🐬", label: "Dolphin" },
  { id: "panda", glyph: "🐼", label: "Panda" },
  { id: "bunny", glyph: "🐰", label: "Bunny" },
  { id: "golden", glyph: "🐶", label: "Golden retriever" },
  { id: "goldfish", glyph: "🐟", label: "Goldfish" },
  { id: "brain", glyph: "🧠", label: "Brain (future neurosurgeon)" },
  { id: "anatomy", glyph: "🫀", label: "Anatomical heart" },
] as const;

export function sealGlyph(id: string | null | undefined) {
  return SEALS.find((s) => s.id === id)?.glyph ?? "S";
}
