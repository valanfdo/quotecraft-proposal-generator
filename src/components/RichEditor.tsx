import { useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

interface Props {
  html: string;
  label: string;
  onChange: (html: string) => void;
}

/** In-place rich-text editor. The formatting toolbar only appears while the section is focused. */
export function RichEditor({ html, label, onChange }: Props) {
  const [focused, setFocused] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        blockquote: false,
        horizontalRule: false,
        strike: false,
        link: false,
        underline: false,
      }),
    ],
    content: html,
    editorProps: { attributes: { class: "prose", "aria-label": `${label} (editable)`, role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  });

  const state = useEditorState({
    editor,
    selector: (ctx) => ({
      bold: ctx.editor?.isActive("bold") ?? false,
      italic: ctx.editor?.isActive("italic") ?? false,
      bullet: ctx.editor?.isActive("bulletList") ?? false,
      ordered: ctx.editor?.isActive("orderedList") ?? false,
    }),
  });

  const btn = (name: string, active: boolean | undefined, run: () => void, text: string) => (
    <button
      type="button"
      className={`tb-btn${active ? " active" : ""}`}
      aria-pressed={active}
      aria-label={name}
      title={name}
      // Keep focus in the editor when clicking toolbar buttons.
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {text}
    </button>
  );

  return (
    <div className={`rich${focused ? " focused" : ""}`}>
      {focused && editor && (
        <div className="toolbar" role="toolbar" aria-label={`Format ${label}`}>
          {btn("Bold", state?.bold, () => editor.chain().focus().toggleBold().run(), "B")}
          {btn("Italic", state?.italic, () => editor.chain().focus().toggleItalic().run(), "I")}
          {btn("Bullet list", state?.bullet, () => editor.chain().focus().toggleBulletList().run(), "•")}
          {btn("Numbered list", state?.ordered, () => editor.chain().focus().toggleOrderedList().run(), "1.")}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
