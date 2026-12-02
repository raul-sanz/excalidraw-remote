"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ThemeControl from "@/components/ThemeControl";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setError("Usuario o contraseña incorrectos");
    }
  }

  return (
    <main className="login-wrap">
      <div className="login-theme">
        <ThemeControl />
      </div>
      <form onSubmit={onSubmit} className="login-card">
        <div className="login-brand">
          <span className="brand-mark">✏️</span>
          <h1>draw-central</h1>
          <p>Acceso privado a tus tableros</p>
        </div>
        <input
          className="input"
          placeholder="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoFocus
        />
        <input
          className="input"
          placeholder="Contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary" disabled={loading} type="submit">
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
