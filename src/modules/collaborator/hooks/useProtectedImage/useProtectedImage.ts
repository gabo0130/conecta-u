"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { apiClient } from "@/apis/client";

/**
 * v2.3 (F3): las fotos de perfil se sirven por el backend con autorización (no hay URL pública).
 * Se descargan con el token y se muestran con una URL local. `version` (la fecha de la foto)
 * cambia con cada foto nueva: sin ella se usaría la guardada.
 */
const cache = new Map<string, Promise<string | null>>();

function load(path: string, version: string): Promise<string | null> {
  const key = `${path}?v=${version}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = apiClient
      .get<Blob>(path, { params: { v: version }, responseType: "blob" })
      .then((response) => URL.createObjectURL(response.data))
      .catch((error: unknown) => {
        cache.delete(key);
        // Sin foto o sin permiso: se muestran las iniciales.
        if (isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0)) return null;
        throw error;
      });
    cache.set(key, pending);
  }
  return pending;
}

/** URL local de la imagen, o `null` mientras carga, si no hay foto o si falla. */
export function useProtectedImage(path: string | null, version: string | null | undefined) {
  const [loaded, setLoaded] = useState<{ key: string; url: string | null } | null>(null);
  const key = path && version ? `${path}?v=${version}` : null;

  useEffect(() => {
    if (!path || !version || !key) return;
    let cancelled = false;
    load(path, version)
      .then((url) => {
        if (!cancelled) setLoaded({ key, url });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, url: null });
      });
    return () => {
      cancelled = true;
    };
  }, [path, version, key]);

  return loaded && loaded.key === key ? loaded.url : null;
}

/** Olvida las fotos guardadas de una ruta (tras subir o quitar una). */
export function forgetProtectedImage(path: string) {
  for (const key of cache.keys()) {
    if (key.startsWith(`${path}?`)) cache.delete(key);
  }
}
