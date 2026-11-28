import Image from "@tiptap/extension-image";

/** Quick sizes in the toolbar: % of the letter's writing width. null = the default polaroid size. */
export const PHOTO_SIZES: { label: string; title: string; width: number | null }[] = [
  { label: "S", title: "Small photo", width: 35 },
  { label: "M", title: "Medium photo", width: 55 },
  { label: "L", title: "Large photo", width: 80 },
  { label: "Full", title: "Full width photo", width: 100 },
  { label: "Auto", title: "Default photo size", width: null },
];

const MIN = 20;
const MAX = 100;
const clamp = (n: number) => Math.max(MIN, Math.min(MAX, Math.round(n)));

function readWidth(el: HTMLElement): number | null {
  const m = /(?:^|;)\s*width:\s*(\d+(?:\.\d+)?)%/i.exec(el.getAttribute("style") || "");
  return m ? clamp(Number(m[1])) : null;
}

/**
 * The image node, sized as a percentage of the letter (style="width: 55%") so a photo
 * takes the same share of the page on her phone as on the writer's computer.
 * In the editor, a selected photo shows a corner handle to drag it to any size.
 */
export const PhotoImage = Image.extend({
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      title: { default: null },
      width: {
        default: null,
        parseHTML: (el) => readWidth(el as HTMLElement),
        renderHTML: (attrs) => (attrs.width ? { style: `width: ${attrs.width}%` } : {}),
      },
    };
  },

  addNodeView() {
    return ({ node: initial, getPos, editor }) => {
      let node = initial;
      const dom = document.createElement("div");
      dom.className = "photo-node";
      const img = document.createElement("img");
      img.draggable = false;
      const handle = document.createElement("span");
      handle.className = "photo-handle";
      handle.contentEditable = "false";
      handle.title = "Drag to resize";
      const badge = document.createElement("span");
      badge.className = "photo-size-badge";
      badge.contentEditable = "false";
      dom.append(img, handle, badge);

      const placeHandle = () => {
        handle.style.left = `${img.offsetLeft + img.offsetWidth - 13}px`;
        handle.style.top = `${img.offsetTop + img.offsetHeight - 13}px`;
      };
      img.addEventListener("load", placeHandle);

      const sync = () => {
        if (img.getAttribute("src") !== node.attrs.src) img.src = node.attrs.src ?? "";
        img.alt = node.attrs.alt ?? "";
        const w = node.attrs.width as number | null;
        img.style.width = w ? `${w}%` : "";
        img.classList.toggle("sized", !!w);
        placeHandle();
      };
      sync();

      let startX = 0;
      let startPx = 0;
      let current: number | null = null;

      const onMove = (e: PointerEvent) => {
        const full = dom.getBoundingClientRect().width || 1;
        // The photo is centred, so dragging one corner grows it on both sides.
        current = clamp(((startPx + (e.clientX - startX) * 2) / full) * 100);
        img.style.width = `${current}%`;
        img.classList.add("sized");
        badge.textContent = `${current}%`;
        placeHandle();
      };
      const onUp = (e: PointerEvent) => {
        handle.releasePointerCapture?.(e.pointerId);
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        dom.classList.remove("resizing");
        const pos = typeof getPos === "function" ? getPos() : undefined;
        if (current != null && typeof pos === "number") {
          editor.chain().setNodeSelection(pos).updateAttributes(this.name, { width: current }).run();
        }
        current = null;
      };
      handle.addEventListener("pointerdown", (e) => {
        if (!editor.isEditable) return;
        e.preventDefault();
        e.stopPropagation();
        startX = e.clientX;
        startPx = img.getBoundingClientRect().width;
        badge.textContent = `${clamp((startPx / (dom.getBoundingClientRect().width || 1)) * 100)}%`;
        dom.classList.add("resizing");
        handle.setPointerCapture?.(e.pointerId);
        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", onUp);
        handle.addEventListener("pointercancel", onUp);
      });

      return {
        dom,
        update(updated) {
          if (updated.type !== node.type) return false;
          node = updated;
          sync();
          return true;
        },
        selectNode() { dom.classList.add("selected"); requestAnimationFrame(placeHandle); },
        deselectNode() { dom.classList.remove("selected"); },
        stopEvent: (e) => e.target === handle || e.target === badge,
        ignoreMutation: () => true,
      };
    };
  },
});
