"use client";

import { createSharedRequest } from "@/apis/shared-request";
import type { AcademicStructureResponse } from "@/apis/interfaces/catalogs";
import { useSharedCatalog } from "../useSharedCatalog/useSharedCatalog";

/** v2.3 (F1): árbol activo Facultad → Departamento → Programa → Grupo o Semillero. Público. */
export const academicStructureRequest = createSharedRequest<AcademicStructureResponse>("/catalogs/academic-structure");
const selectFaculties = (data: AcademicStructureResponse) => data.faculties;

export function useAcademicStructure() {
  const { items, ...state } = useSharedCatalog(
    academicStructureRequest,
    selectFaculties,
    "No se pudo cargar la estructura académica.",
  );
  return { faculties: items, ...state };
}
