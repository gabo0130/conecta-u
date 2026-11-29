"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Button } from "../../atoms";
import { PersonAvatar } from "../PersonAvatar/PersonAvatar";
import { getErrorMessage } from "@/utils/get-error-message";
import { notify } from "@/utils/notify";
import styles from "./PhotoField.module.css";

export const PHOTO_MAX_SIZE_MB = 2;
const PHOTO_TYPES = ["image/png", "image/jpeg"];

/** Validación previa en el navegador; el backend la repite por el contenido real del archivo. */
export function photoFileError(file: File): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "La foto debe ser una imagen JPG o PNG.";
  if (file.size > PHOTO_MAX_SIZE_MB * 1024 * 1024) {
    return `La foto supera el tamaño máximo permitido (${PHOTO_MAX_SIZE_MB} MB).`;
  }
  return null;
}

type PhotoFieldProps = {
  fullName: string;
  photoPath: string;
  photoUpdatedAt: string | null;
  /** Sin `onUpload`, solo se ve y (si hay `onRemove`) se quita: así la usa el ADMIN. */
  onUpload?: (file: File) => Promise<unknown>;
  onRemove?: () => Promise<unknown>;
  size?: number;
};

/** v2.3 (F3, RF3 · RF11): foto de perfil con subir, cambiar y quitar. */
export function PhotoField({ fullName, photoPath, photoUpdatedAt, onUpload, onRemove, size = 76 }: PhotoFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true);
    try {
      await action();
      void notify.success(success);
    } catch (err) {
      void notify.error(getErrorMessage(err, failure));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file || !onUpload) return;
    const invalid = photoFileError(file);
    if (invalid) {
      void notify.error(invalid);
      return;
    }
    void run(
      () => onUpload(file),
      photoUpdatedAt ? "Tu foto se cambió." : "Tu foto quedó guardada.",
      "No se pudo guardar la foto.",
    );
  };

  return (
    <div className={styles.root}>
      <PersonAvatar
        fullName={fullName}
        photoPath={photoPath}
        photoUpdatedAt={photoUpdatedAt}
        size={size}
        radius={20}
      />
      {onUpload || (onRemove && photoUpdatedAt) ? (
        <div className={styles.actions}>
          {onUpload ? (
            <>
              <input
                ref={input}
                type="file"
                accept="image/png,image/jpeg"
                hidden
                aria-label="Foto de perfil (JPG o PNG, máx. 2 MB)"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<Camera size={14} />}
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                {photoUpdatedAt ? "Cambiar foto" : "Subir foto"}
              </Button>
            </>
          ) : null}
          {onRemove && photoUpdatedAt ? (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<Trash2 size={14} />}
              disabled={busy}
              onClick={() => void run(onRemove, "La foto se quitó.", "No se pudo quitar la foto.")}
            >
              Quitar foto
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
