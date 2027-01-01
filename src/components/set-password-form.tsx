"use client";

import { useActionState, useState } from "react";
import { setInitialPasswordAction, type PasswordActionState } from "@/modules/auth/password-actions";

const empty: PasswordActionState = {};
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_";

function generateStrongPassword(length = 16) {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => PASSWORD_ALPHABET[value % PASSWORD_ALPHABET.length]).join("");
}

export function SetPasswordForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(setInitialPasswordAction, empty);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleGenerate() {
    const generated = generateStrongPassword(16);
    setPassword(generated);
    setConfirmPassword(generated);
    setVisible(true);
    setCopied(false);
  }

  async function handleCopy() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="button-secondary text-sm" onClick={handleGenerate}>
          Generate strong password
        </button>
        {password && (
          <>
            <button type="button" className="button-secondary text-sm" onClick={() => setVisible((current) => !current)}>
              {visible ? "Hide" : "Show"}
            </button>
            <button type="button" className="button-secondary text-sm" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy password"}
            </button>
          </>
        )}
      </div>
      <label className="field-label">
        Create a password
        <input
          className="field"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setCopied(false);
          }}
          required
        />
        <span className="field-hint">At least 10 characters. Save or copy it before continuing.</span>
      </label>
      <label className="field-label">
        Confirm password
        <input
          className="field"
          name="confirmPassword"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="button-primary w-full" disabled={pending}>
        {pending ? "Saving…" : "Set password and continue"}
      </button>
    </form>
  );
}
