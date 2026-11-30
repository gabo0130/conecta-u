"use client";

import { Select } from "../../atoms";
import { useAcademicStructure } from "@/modules/catalogs/hooks/useAcademicStructure/useAcademicStructure";
import { RESEARCH_GROUP_TYPE_LABEL, researchGroupsOf } from "@/modules/catalogs/utils/academic-structure";

type ResearchGroupSelectProps = {
  /** Programa de la persona: solo se ofrecen sus semilleros y grupos. */
  programId: string | undefined;
  value: string;
  onChange: (researchGroupId: string) => void;
  /** Texto guardado antes de v2.3 que no quedó en el catálogo: se muestra como referencia. */
  legacyName?: string | null;
  disabled?: boolean;
};

/**
 * v2.3 (F1, RF3 · RF11): semillero o grupo de investigación elegido del catálogo del programa de
 * la persona. Al cambiar de programa la lista cambia; si el elegido no está, queda «Ninguno».
 */
export function ResearchGroupSelect({ programId, value, onChange, legacyName, disabled }: ResearchGroupSelectProps) {
  const { faculties, isLoading } = useAcademicStructure();
  const groups = researchGroupsOf(faculties, programId);
  const known = groups.some((group) => group.id === value);
  const helperText = !programId
    ? "Primero elige el programa."
    : groups.length === 0 && !isLoading
      ? "Tu programa aún no tiene semilleros ni grupos en el catálogo."
      : legacyName && !value
        ? `Registrado antes como «${legacyName}». Elígelo del catálogo si aparece.`
        : undefined;

  return (
    <Select
      label="Semillero o grupo de investigación (opcional)"
      isLoading={isLoading}
      disabled={disabled || !programId}
      helperText={helperText}
      options={[
        { value: "", label: "Ninguno" },
        ...groups.map((group) => ({
          value: group.id,
          label: `${group.name} · ${RESEARCH_GROUP_TYPE_LABEL[group.type]}`,
        })),
      ]}
      value={known ? value : ""}
      onValueChange={onChange}
    />
  );
}
