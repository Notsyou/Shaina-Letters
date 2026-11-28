"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addSticker } from "../actions";

export default function StickerUpload() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function upload(files: FileList) {
    setBusy(true);
    setMsg(null);
    let added = 0;
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload?kind=sticker", { method: "POST", body: fd });
        const text = await res.text();
        let data: { url?: string; error?: string } = {};
        try { data = JSON.parse(text); } catch {}
        if (!res.ok || !data.url) throw new Error(`${file.name}: ${data.error || `upload failed (HTTP ${res.status})`}`);
        const r = await addSticker(data.url);
        if (r.error) throw new Error(`${file.name}: ${r.error}`);
        added++;
      }
      setMsg(`Added ${added} sticker${added === 1 ? "" : "s"}.`);
    } catch (e) {
      setMsg((added ? `Added ${added}, then: ` : "") + (e instanceof Error ? e.message : "Upload failed"));
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return (
    <div className="sticker-upload">
      <label className="btn-wax" style={{ cursor: busy ? "wait" : "pointer" }}>
        {busy ? "Uploading…" : "＋ Add stickers"}
        <input
          type="file"
          accept="image/png,image/gif,image/webp,image/jpeg"
          multiple
          hidden
          disabled={busy}
          onChange={(e) => {
            if (e.target.files?.length) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {msg && <span className="form-msg">{msg}</span>}
    </div>
  );
}
