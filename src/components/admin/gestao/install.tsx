"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { recovery, savePushSubscription } from "@/app/gerenciar/operations";
type Prompt = Event & { prompt: () => Promise<void> };
export function RegisterManagementWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/gestao-sw.js", { scope: "/gerenciar" }).catch(() => {});
    }
  }, []);
  return null;
}

export function PushAlerts({ publicKey }: { publicKey: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function toggle() {
    if (!("Notification" in window) || !("PushManager" in window) || !("serviceWorker" in navigator)) {
      setMessage("Notificações indisponíveis neste navegador.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (!enabled && await Notification.requestPermission() !== "granted") {
        setMessage("Permita as notificações nas configurações do navegador.");
        return;
      }
      const worker = await navigator.serviceWorker.getRegistration("/gerenciar");
      if (!worker?.active) throw new Error("Aplicativo ainda indisponível.");
      const current = await worker.pushManager.getSubscription();
      if (enabled) {
        if (current && !await savePushSubscription(current.endpoint)) throw new Error();
        await current?.unsubscribe();
        setEnabled(false);
      } else {
        const encoded = publicKey.replaceAll("-", "+").replaceAll("_", "/");
        const applicationServerKey = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
        const subscription = current ?? await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
        const keys = subscription.toJSON().keys;
        if (!keys?.auth || !keys.p256dh || !await savePushSubscription(subscription.endpoint, keys)) {
          if (!current) await subscription.unsubscribe();
          throw new Error();
        }
        setEnabled(true);
      }
    } catch {
      setMessage("Não foi possível atualizar as notificações neste aparelho.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      void navigator.serviceWorker.ready.then(worker => worker.pushManager.getSubscription())
        .then(subscription => setEnabled(!!subscription)).catch(() => {});
    }
  }, []);
  return (
    <div>
      <button type="button" disabled={busy} onClick={toggle}>
        {enabled ? "Desativar notificações neste aparelho" : "Ativar notificações neste aparelho"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export function Install() {
  const [prompt, set] = useState<Prompt>(),
    [help, show] = useState(false);
  useEffect(() => {
    function capture(e: Event) {
      e.preventDefault();
      set(e as Prompt);
    }
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);
  return (
    <>
      <button
        type="button"
        className="install-castro"
        onClick={async () => {
          if (prompt) {
            await prompt.prompt();
            set(undefined);
          } else show(!help);
        }}
      >
        <Download size={16} /> Instalar aplicativo
      </button>
      {help && (
        <p>
          No iPhone, abra no Safari e use Compartilhar → Adicionar à Tela de
          Início. No computador ou Android, procure Instalar aplicativo no menu
          do navegador. A instalação depende de HTTPS ou localhost e de um
          navegador compatível.
        </p>
      )}
    </>
  );
}
export function Recover() {
  const [msg, set] = useState("");
  return (
    <details>
      <summary>Ativar convite ou recuperar senha</summary>
      <form
        className="admin-form"
        action={async (form) => {
          try {
            set(
              await recovery(
                String(form.get("email")),
                String(form.get("code")),
                String(form.get("password")),
                form.has("invite"),
              ),
            );
          } catch {
            set("Não foi possível conectar.");
          }
        }}
      >
        <label>
          E-mail
          <input type="email" name="email" required />
        </label>
        <label>
          <input type="checkbox" name="invite"/> Estou usando um convite da loja
        </label>
        <label>
          Código recebido (deixe vazio para solicitar recuperação)
          <input name="code" inputMode="numeric" />
        </label>
        <label>
          Nova senha
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
          />
        </label>
        <button className="button button-dark">
          Solicitar código ou redefinir senha
        </button>
        <p role="status">{msg}</p>
      </form>
    </details>
  );
}
