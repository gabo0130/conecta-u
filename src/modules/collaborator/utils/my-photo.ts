"use client";

import { useSyncExternalStore } from "react";

/**
 * v2.3 (F3): versión de la foto de la persona con sesión. La fija «Mi perfil» al cargarla, subirla
 * o quitarla, y el menú de la cuenta la usa para mostrar la foto sin volver a pedir el perfil.
 * `undefined`: aún no se sabe; `null`: sin foto.
 */
let version: string | null | undefined;
const listeners = new Set<() => void>();

export function setMyPhotoVersion(next: string | null) {
  if (next === version) return;
  version = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMyPhotoVersion() {
  return useSyncExternalStore(
    subscribe,
    () => version,
    () => undefined,
  );
}

export const MY_PHOTO_PATH = "/collaborators/me/photo";
