"use client";

import { useActionState, useState } from "react";
import { loginCatalog } from "@/app/gerenciar/actions";

export function CatalogLogin() {
  const [error, action, pending] = useActionState(loginCatalog, "");
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <form className="admin-form" action={action}>
      <label>E-mail<input type="email" name="email" autoComplete="username" required maxLength={254} /></label>
      <div className="admin-password-field">
        <label htmlFor="catalog-password">Senha</label>
        <div className="admin-password-control">
          <input id="catalog-password" type={passwordVisible ? "text" : "password"} name="password" autoComplete="current-password" required maxLength={128} />
          <button
            className="admin-password-toggle"
            type="button"
            aria-controls="catalog-password"
            aria-label={passwordVisible ? "Ocultar senha" : "Mostrar senha"}
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="2.5" />
              {passwordVisible && <path d="m4 4 16 16" />}
            </svg>
          </button>
        </div>
      </div>
      <label>Código de duas etapas (se ativado)<input name="otp" autoComplete="one-time-code" inputMode="numeric" maxLength={6} /></label>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
