"use client";

export async function printReceipt(file: Blob, title: string) {
  const { renderAsync } = await import("docx-preview");
  const frame = document.createElement("iframe");
  frame.title = "Recibo oficial para impressão";
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, {
    position: "fixed", left: "-10000px", top: "0", width: "210mm", height: "297mm", border: "0",
  });
  document.body.append(frame);

  try {
    const target = frame.contentWindow;
    const doc = frame.contentDocument;
    if (!target || !doc) throw new Error("Prévia de impressão indisponível.");
    await renderAsync(file, doc.body, doc.head, {
      hideWrapperOnPrint: true,
      useBase64URL: true,
      renderAltChunks: false,
    });
    doc.title = title;
    doc.documentElement.lang = "pt-BR";
    const styles = doc.createElement("style");
    styles.textContent = `
      @page { size: A4; margin: 0; }
      html, body { margin: 0; }
      @media print {
        body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .docx-wrapper > section.docx { box-shadow: none; margin-inline: auto; }
        section.docx > footer { break-inside: avoid; }
      }
    `;
    doc.head.append(styles);
    await doc.fonts.ready;
    await Promise.all(Array.from(doc.images, (image) => image.decode()));
    // Leave room for browser font metrics and print rounding on the Word page.
    const a4Height = 297 * 96 / 25.4;
    for (const page of doc.querySelectorAll<HTMLElement>("section.docx")) {
      const scale = Math.min(0.93, (a4Height - 2) / page.offsetHeight);
      if (scale >= 0.8) page.style.zoom = String(scale);
    }
    target.addEventListener("afterprint", () => frame.remove(), { once: true });
    target.focus();
    target.print();
  } catch (error) {
    frame.remove();
    throw error;
  }
}
