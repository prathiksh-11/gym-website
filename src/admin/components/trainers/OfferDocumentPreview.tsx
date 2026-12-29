import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

interface OfferDocumentPreviewProps {
  frameRef: RefObject<HTMLIFrameElement>;
  title: string;
  html: string;
  editing: boolean;
  onChange: (html: string) => void;
}

const readHtml = (doc: Document) => {
  const copy = doc.documentElement.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[contenteditable]').forEach((el) => el.removeAttribute('contenteditable'));
  return `<!DOCTYPE html>\n${copy.outerHTML}`;
};

/** Shows a document as it will print. While editing, its text can be typed into directly. */
export const OfferDocumentPreview = ({
  frameRef,
  title,
  html,
  editing,
  onChange,
}: OfferDocumentPreviewProps) => {
  // Reloading the frame loses the cursor, so our own edits never go back into it.
  const [source, setSource] = useState(html);
  const typed = useRef(html);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (html === typed.current) return;
    typed.current = html;
    setSource(html);
  }, [html]);

  const applyEditing = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    const page = doc?.querySelector<HTMLElement>('.document');
    if (!doc || !page) return;

    page.contentEditable = editing ? 'true' : 'inherit';
    page.style.outline = 'none';
    page.oninput = () => {
      typed.current = readHtml(doc);
      onChangeRef.current(typed.current);
    };
    // Text copied from Word or a website comes in without its own fonts and colours.
    page.onpaste = (event) => {
      event.preventDefault();
      doc.execCommand('insertText', false, event.clipboardData?.getData('text/plain') ?? '');
    };
    page.ondrop = (event) => event.preventDefault();
    if (editing) doc.execCommand('defaultParagraphSeparator', false, 'p');
  }, [editing, frameRef]);

  useEffect(applyEditing, [applyEditing]);

  return <iframe ref={frameRef} title={title} srcDoc={source} onLoad={applyEditing} />;
};
