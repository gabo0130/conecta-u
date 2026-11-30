"use client";

import { createSharedRequest } from "@/apis/shared-request";
import type { KnowledgeAreasResponse } from "@/apis/interfaces/catalogs";
import { useSharedCatalog } from "../useSharedCatalog/useSharedCatalog";

/** v2.3 (F2): áreas de conocimiento activas (OCDE) para registrar un proyecto. */
export const knowledgeAreasRequest = createSharedRequest<KnowledgeAreasResponse>("/catalogs/knowledge-areas");
const selectAreas = (data: KnowledgeAreasResponse) => data.knowledgeAreas;

export function useKnowledgeAreasCatalog() {
  const { items, ...state } = useSharedCatalog(
    knowledgeAreasRequest,
    selectAreas,
    "No se pudieron cargar las áreas de conocimiento.",
  );
  return { knowledgeAreas: items, ...state };
}
