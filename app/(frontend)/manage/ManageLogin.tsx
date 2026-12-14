"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./manage.module.css";

/** Signs in with the same account as /admin (Payload's users collection). */
export function ManageLogin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/users/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
      });
      if (!res.ok) {
        setError("That email and password don't match. Check them and try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`panel ${styles.login}`} onSubmit={onSubmit}>
      <h1>Sign in to manage products</h1>
      <p>Use the same email and password as the shop admin.</p>
      <label className={styles.field}>
        <span>Email</span>
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={styles.primary} disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className={styles.small}>
        No account yet? Create the first one at <Link href="/admin">/admin</Link>.{" "}
        Forgot your password? <Link href="/admin/forgot">Reset it</Link>.
      </p>
    </form>
  );
}
