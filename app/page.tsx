"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ThemeControl from "@/components/ThemeControl";

type Scene = { id: string; updatedAt: number; elements?: number };

const AVATAR_HUES = ["verde", "ambar", "violeta", "azul", "rosa", "teal"];

function hueFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return AVATAR_HUES[Math.abs(h) % AVATAR_HUES.length];
}

function initialsFor(id: string): string {
  const clean = id.replace(/[-_]+/g, " ").trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function statusFor(updatedAt: number): { label: string; tone: string } {
  const diff = Date.now() - updatedAt;
  if (diff < 2 * 60 * 60 * 1000) return { label: "Reciente", tone: "verde" };
  if (diff < 7 * 24 * 60 * 60 * 1000) return { label: "Activo", tone: "ambar" };
  return { label: "Archivado", tone: "gris" };
}

export default function Home() {
  const router = useRouter();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    fetch("/api/scenes")
      .then((r) => (r.ok ? r.json() : { scenes: [] }))
      .then((d) => setScenes(d.scenes ?? []))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDialogOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen]);

  const filtered = useMemo(
    () =>
      scenes.filter((s) =>
        s.id.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [scenes, query]
  );

  function createBoard() {
    const id = newName.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (id) router.push(`/b/${id}`);
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function deleteBoard(id: string) {
    if (!window.confirm(`¿Eliminar el tablero "${id}"? No se puede deshacer.`)) {
      return;
    }
    const res = await fetch(`/api/scenes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setScenes((s) => s.filter((x) => x.id !== id));
    }
  }

  return (
    <main className="page">
      <div className="container">
        <div className="top-row">
          <ThemeControl />
          <button onClick={logout} className="btn">
            Salir
          </button>
        </div>

        <p className="home-eyebrow">Panel general</p>
        <div className="home-head">
          <div>
            <h1 className="home-title">Tableros</h1>
            <p className="home-sub">
              Dibuja y mantén al día todos tus tableros desde un solo lugar.
            </p>
          </div>
          <button className="btn-dark" onClick={() => setDialogOpen(true)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Nuevo tablero
          </button>
        </div>

        <div className="search-row">
          <label className="search-box">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar tableros…"
            />
          </label>
          <span className="board-count">
            {loading ? "…" : `${filtered.length} tableros`}
          </span>
        </div>

        {loading ? (
          <p className="muted">Cargando tableros…</p>
        ) : filtered.length === 0 ? (
          <div className="empty">
            {query ? (
              <>
                <span className="empty-icon">🔍</span>
                <p style={{ margin: "0 0 6px", fontWeight: 600 }}>
                  Sin resultados para “{query}”
                </p>
                <p style={{ margin: 0, fontSize: 13.5 }}>
                  Prueba con otro nombre o crea un tablero nuevo.
                </p>
              </>
            ) : (
              <>
                <span className="empty-icon">🎨</span>
                <p style={{ margin: "0 0 6px", fontWeight: 600 }}>
                  Sin tableros todavía
                </p>
                <p style={{ margin: 0, fontSize: 13.5 }}>
                  Pulsa “Nuevo tablero” para empezar el primero.
                </p>
              </>
            )}
          </div>
        ) : (
          <ul className="board-grid">
            {filtered.map((s) => {
              const status = statusFor(s.updatedAt);
              return (
                <li key={s.id} className="board-item">
                  <div className="board-card">
                    <div className="board-card-top">
                      <span className={`avatar hue-${hueFor(s.id)}`}>
                        {initialsFor(s.id)}
                      </span>
                      <span className={`badge tone-${status.tone}`}>
                        {status.label}
                      </span>
                    </div>
                    <h3 className="board-name">{s.id}</h3>
                    <p className="board-desc">
                      {s.elements === undefined
                        ? "—"
                        : `${s.elements} ${
                            s.elements === 1 ? "elemento" : "elementos"
                          }`}
                    </p>
                    <div className="board-divider" />
                    <div className="board-footer">
                      <span title={new Date(s.updatedAt).toLocaleString()}>
                        Actualizado {timeAgo(s.updatedAt)}
                      </span>
                      <span className="board-actions">
                        <button
                          className="board-delete"
                          title={`Eliminar ${s.id}`}
                          aria-label={`Eliminar ${s.id}`}
                          onClick={() => deleteBoard(s.id)}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                          </svg>
                        </button>
                        <button
                          className="board-edit"
                          title={`Editar ${s.id}`}
                          aria-label={`Editar ${s.id}`}
                          onClick={() => router.push(`/b/${s.id}`)}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {dialogOpen && (
        <div className="dialog-overlay" onClick={() => setDialogOpen(false)}>
          <form
            className="dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              createBoard();
            }}
          >
            <h2>Nuevo tablero</h2>
            <p>Se abrirá enseguida y se guarda al dibujar.</p>
            <input
              className="input"
              autoFocus
              placeholder="p. ej. sprint-12"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="dialog-actions">
              <button type="button" className="btn" onClick={() => setDialogOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-dark">
                Crear
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `hace ${d} ${d === 1 ? "día" : "días"}`;
  return new Date(ts).toLocaleDateString();
}
