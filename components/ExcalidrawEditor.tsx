"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import ThemeControl from "./ThemeControl";

// Wrapper con el SDK completo (y el menú propio): el paquete usa `window`
// al evaluarse, así que se carga solo en el navegador.
const Excalidraw = dynamic(
  async () => (await import("./ExcalidrawBoard")).default,
  { ssr: false }
);

type Props = { sceneId: string };

type SaveState = "cargando" | "listo" | "guardando" | "guardado" | "error";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Snapshot = { elements: any; appState: any; files: any };

export default function ExcalidrawEditor({ sceneId }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [initialData, setInitialData] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState<SaveState>("cargando");
  const [loadError, setLoadError] = useState<
    "unauthorized" | "load-error" | null
  >(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Snapshot | null>(null);
  const dirty = useRef(false);
  const unmounted = useRef(false);
  const hasContent = useRef(false);
  // Estado cargado de la base: el piso de elementos. Un onChange que traiga
  // menos es el eco de montaje del SDK (que en algunos equipos suelta
  // elementos al restaurar) y no debe pisar lo guardado.
  const minElements = useRef(0);
  const libTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const libPending = useRef<any>(null);

  const saveLibrary = useCallback(() => {
    if (!libPending.current) return;
    const items = libPending.current;
    libPending.current = null;
    fetch("/api/library", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    }).catch(() => {
      libPending.current = items;
    });
  }, []);
  const saveRef = useRef<() => void>(() => {});
  const inFlight = useRef(0);
  const stateRef = useRef<SaveState>("cargando");

  const save = useCallback(() => {
    if (!dirty.current || !latest.current) return;
    const snapshot = latest.current;
    dirty.current = false;
    // `collaborators` es un Map en memoria: no se puede serializar a JSON
    // (queda como `{}` y rompe la siguiente carga). Se excluye al guardar.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { collaborators, ...safeAppState } = snapshot.appState ?? {};
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), 8000);
    inFlight.current += 1;
    fetch(`/api/scenes/${encodeURIComponent(sceneId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        elements: snapshot.elements,
        appState: safeAppState,
        files: snapshot.files,
      }),
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        if (!dirty.current) setState("guardado");
      })
      .catch(() => {
        dirty.current = true;
        setState("error");
        // Si el fetch se queda colgado (p. ej. el servidor se reinició con
        // un guardado en vuelo), reintenta solo hasta que salga.
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => saveRef.current(), 3000);
      })
      .finally(() => {
        clearTimeout(abortTimer);
        inFlight.current -= 1;
      });
  }, [sceneId]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const flush = useCallback(() => {
    // A partir de aquí cualquier emisión de Excalidraw es ruido de desmontura
    // (la escena se vacía y puede emitir estados incompletos).
    unmounted.current = true;
    if (timer.current) clearTimeout(timer.current);
    save();
  }, [save]);

  // Si la librería tiene un guardado pendiente, también sale al salir.
  useEffect(() => {
    const flushLib = () => {
      if (libTimer.current) {
        clearTimeout(libTimer.current);
        libTimer.current = null;
      }
      if (libPending.current) saveLibrary();
    };
    window.addEventListener("pagehide", flushLib);
    return () => {
      window.removeEventListener("pagehide", flushLib);
      flushLib();
    };
  }, [saveLibrary]);

  // Resincroniza el flag al recorrer efectos (HMR incluido): el cleanup de
  // abajo lo marca desmontado, y si este efecto no vuelve a correr, todo
  // guardado posterior queda bloqueado.
  useEffect(() => {
    unmounted.current = false;
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  // Vigilante: corrige estados que se quedaron pegados (respuesta perdida,
  // timers congelados en pestaña de fondo) al volver a la pestaña y cada 10s.
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      if (timer.current) return;
      if (dirty.current) {
        saveRef.current();
        return;
      }
      if (stateRef.current === "guardando" && inFlight.current === 0) {
        setState("guardado");
      }
    };
    const id = setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).EXCALIDRAW_ASSET_PATH = "/";
    }
    const scenePromise = fetch(
      `/api/scenes/${encodeURIComponent(sceneId)}`
    ).then(async (r) => {
      if (r.status === 401) {
        // Otra causa típica del "404/401 en otro navegador": ese navegador
        // no tiene la sesión (la cookie de login es por navegador).
        setLoadError("unauthorized");
        return null;
      }
      // 404 = el tablero aún no existe en este servidor: es normal al
      // "abrir / crear", se guardará con el primer trazo.
      if (!r.ok) return null;
      return r.json();
    });
    const libraryPromise = fetch("/api/library")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    Promise.all([scenePromise, libraryPromise])
      .then(([data, lib]) => {
        const libraryItems =
          Array.isArray(lib?.items) && lib.items.length > 0
            ? lib.items
            : undefined;
        if (data && Array.isArray(data.elements)) {
          hasContent.current = data.elements.length > 0;
          minElements.current = data.elements.length;
          // Excalidraw usa un Map para `collaborators`, que no sobrevive a
          // JSON.stringify (se guarda como `{}` y al recargar rompe con
          // `collaborators.forEach is not a function`). Lo excluimos al cargar.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { collaborators, ...safeAppState } = data.appState ?? {};
          setInitialData({
            elements: data.elements,
            appState: safeAppState,
            files: data.files,
            libraryItems,
          });
        } else if (libraryItems) {
          setInitialData({ libraryItems });
        }
        setLoaded(true);
        setState("listo");
      })
      .catch(() => {
        setLoaded(true);
        setLoadError("load-error");
        setState("error");
      });
  }, [sceneId]);

  const onChange = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (elements: any, appState: any, files: any) => {
      if (!loaded || unmounted.current) return;
      if (elements.length < minElements.current) return;
      if (elements.length === 0 && hasContent.current) return;
      if (elements.length > 0) hasContent.current = true;
      latest.current = { elements, appState, files };
      dirty.current = true;
      setState("guardando");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, 1000);
    },
    [loaded, save]
  );

  const onLibraryChange = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (items: any) => {
      if (!loaded || unmounted.current) return;
      libPending.current = items;
      if (libTimer.current) clearTimeout(libTimer.current);
      libTimer.current = setTimeout(saveLibrary, 800);
    },
    [loaded, saveLibrary]
  );

  if (!loaded) {
    return (
      <div className="loading-screen">
        <span className="spinner" />
        Cargando tablero…
      </div>
    );
  }

  if (loadError === "unauthorized") {
    return (
      <div className="loading-screen">
        <p>
          Sin sesión en este navegador.{" "}
          <Link href="/login">Inicia sesión</Link> y vuelve a abrir el tablero.
        </p>
      </div>
    );
  }

  return (
    <div className="editor">
      <div className="editor-bar">
        <Link
          href="/"
          className="editor-back"
          data-blocked={state === "guardando"}
          aria-disabled={state === "guardando"}
          aria-label={
            state === "guardando"
              ? "Guardando… espera un momento"
              : "Volver a tableros"
          }
          onClick={(e) => {
            if (state === "guardando") {
              e.preventDefault();
              return;
            }
            flush();
          }}
        >
          ← Tableros
        </Link>
        <strong className="editor-name">{sceneId}</strong>
        <span className="editor-theme">
          <ThemeControl />
        </span>
        <span className="status-pill" data-state={state}>
          {label(state)}
        </span>
      </div>
      <div className="editor-canvas">
        <Excalidraw
          initialData={initialData}
          onChange={onChange}
          onLibraryChange={onLibraryChange}
        />
      </div>
    </div>
  );
}

function label(s: SaveState): string {
  switch (s) {
    case "cargando":
      return "Cargando…";
    case "listo":
      return "Listo";
    case "guardando":
      return "Guardando…";
    case "guardado":
      return "Guardado ✓";
    case "error":
      return "Error al guardar";
  }
}
