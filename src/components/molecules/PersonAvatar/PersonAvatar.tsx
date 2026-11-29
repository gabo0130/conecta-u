"use client";

import type { CSSProperties } from "react";
import { UserAvatar } from "../../atoms";
import { useProtectedImage } from "@/modules/collaborator/hooks/useProtectedImage/useProtectedImage";
import { getInitials } from "@/modules/collaborator/utils/collaborator-view";

type PersonAvatarProps = {
  fullName: string;
  /** Ruta de la foto en la API (`/collaborators/:id/photo` o `/collaborators/me/photo`). */
  photoPath: string;
  /** Fecha de la foto; `null` = sin foto: se muestran las iniciales. */
  photoUpdatedAt: string | null | undefined;
  size?: number;
  radius?: CSSProperties["borderRadius"];
};

/** v2.3 (F3): foto de perfil de la persona o, si no tiene, sus iniciales. */
export function PersonAvatar({ fullName, photoPath, photoUpdatedAt, size, radius }: PersonAvatarProps) {
  const src = useProtectedImage(photoUpdatedAt ? photoPath : null, photoUpdatedAt);
  return (
    <UserAvatar
      src={src ?? undefined}
      initials={getInitials(fullName)}
      alt={src ? `Foto de ${fullName}` : fullName}
      size={size}
      radius={radius}
    />
  );
}
