"use client";

import { useState, type FormEvent } from "react";
import { FileDown } from "lucide-react";
import { saleReceipt } from "@/app/gerenciar/operations";
import { printReceipt } from "./print-receipt";
import type { Entry } from "@/lib/gestao";

const tests = [
  "Tela",
  "Wi-Fi",
  "Som",
  "Entradas USB",
  "Teclado",
  "Bateria interna",
  "Câmera",
  "Carregador",
];

export function WarrantyReceipt({ sale }: { sale: Entry }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const pdf = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "pdf";
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const checks = tests.map((_, index) =>
        String(data.get("test" + index) ?? ""),
      );
      const bytes = await saleReceipt(
        sale.id,
        checks,
        String(data.get("doc") ?? ""),
      );
      const file = new Blob([new Uint8Array(bytes)], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const title = "Recibo-Castro-" + sale.date + "-" + sale.id.slice(0, 8);
      if (pdf) {
        await printReceipt(file, title);
        return;
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = title + ".docx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError(
        "Não foi possível gerar o recibo. Confira a conexão e atualize a venda.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="g-warranty g-no-print" onSubmit={download}>
      <h3>Recibo e nota de garantia</h3>
      <p>Modelo oficial Castro 2026. Para gerar o PDF, escolha Salvar como PDF na janela de impressão.</p>
      <details className="g-more">
        <summary>
          {sale.doc ? "Testes do equipamento" : "Documento do cliente e testes"}{" "}
          (opcional)
        </summary>
        <div className="g-fields">
          {!sale.doc && (
            <label className="g-wide">
              RG, CPF ou CNPJ
              <input name="doc" maxLength={40} />
            </label>
          )}
          {tests.map((test, index) => (
            <label key={test}>
              {test}
              <select name={"test" + index} defaultValue="">
                <option value="">Deixar em branco</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
              </select>
            </label>
          ))}
        </div>
        <small>
          Os dados preenchidos aqui valem somente para este arquivo.
        </small>
      </details>
      <div className="g-actions">
        <button type="submit" value="pdf" className="g-primary" disabled={busy}>
          <FileDown size={16} />
          {busy ? "Gerando recibo…" : "Salvar recibo oficial em PDF"}
        </button>
        <button type="submit" value="docx" disabled={busy}>
          Baixar recibo e garantia (.docx)
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
