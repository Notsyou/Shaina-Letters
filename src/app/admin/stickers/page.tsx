import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import AdminBar from "@/components/AdminBar";
import { deleteSticker } from "../actions";
import StickerUpload from "./StickerUpload";

export default async function Stickers() {
  await requireAdmin();
  const db = await getDb();
  const list = await db.select().from(schema.stickers).orderBy(asc(schema.stickers.id));

  return (
    <main className="admin">
      <AdminBar title="Her stickers" />
      <p className="help" style={{ marginTop: 0 }}>
        These show up under the emoji reactions on every letter. PNG, GIF or WEBP; transparent and animated stickers work.
      </p>
      <StickerUpload />
      {list.length === 0 ? (
        <p className="empty-note">No stickers yet.</p>
      ) : (
        <div className="sticker-grid">
          {list.map((s) => (
            <div className="sticker-tile" key={s.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.url} alt="" loading="lazy" />
              <form action={deleteSticker.bind(null, s.id)}>
                <button className="btn-plain" type="submit" title="Delete this sticker. Any reactions she made with it are removed too.">
                  Delete
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
