import { Mark, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    meaning: {
      setMeaning: (meaning: string) => ReturnType;
      unsetMeaning: () => ReturnType;
    };
  }
}

/** The writer's own meaning for a word: <span data-meaning="...">word</span>. She taps it to read the meaning. */
export const Meaning = Mark.create({
  name: "meaning",
  priority: 1100, // wins over textStyle when parsing <span>
  inclusive: false,
  excludes: "",

  addAttributes() {
    return {
      meaning: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-meaning"),
        renderHTML: (attrs) => (attrs.meaning ? { "data-meaning": attrs.meaning } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-meaning]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setMeaning: (meaning) => ({ commands }) => commands.setMark(this.name, { meaning }),
      unsetMeaning: () => ({ commands }) => commands.unsetMark(this.name, { extendEmptyMarkRange: true }),
    };
  },
});
