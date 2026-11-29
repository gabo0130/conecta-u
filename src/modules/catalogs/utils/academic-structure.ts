import type {
  AcademicTreeFaculty,
  AcademicTreeProgram,
  KnowledgeArea,
  ResearchGroupType,
} from "@/apis/interfaces/catalogs";

export const RESEARCH_GROUP_TYPE_LABEL: Record<ResearchGroupType, string> = {
  GRUPO_INVESTIGACION: "Grupo de investigación",
  SEMILLERO: "Semillero",
};

export const RESEARCH_GROUP_TYPE_OPTIONS = (Object.keys(RESEARCH_GROUP_TYPE_LABEL) as ResearchGroupType[]).map(
  (value) => ({ value, label: RESEARCH_GROUP_TYPE_LABEL[value] }),
);

/** Programa del árbol con su facultad y departamento (para preseleccionar los selects en cascada). */
export interface ProgramPath {
  facultyId: string;
  departmentId: string;
  program: AcademicTreeProgram;
}

export function findProgramPath(faculties: AcademicTreeFaculty[], programId: string): ProgramPath | null {
  for (const faculty of faculties) {
    for (const department of faculty.departments) {
      const program = department.programs.find((candidate) => candidate.id === programId);
      if (program) return { facultyId: faculty.id, departmentId: department.id, program };
    }
  }
  return null;
}

/** Semilleros y grupos activos del programa; vacío si el programa no está en el árbol. */
export function researchGroupsOf(faculties: AcademicTreeFaculty[], programId: string | undefined) {
  if (!programId) return [];
  return findProgramPath(faculties, programId)?.program.researchGroups ?? [];
}

/** Áreas principales con sus subáreas, en orden alfabético (para el selector del proyecto). */
export function groupKnowledgeAreas(areas: KnowledgeArea[]) {
  const byName = (a: KnowledgeArea, b: KnowledgeArea) => a.name.localeCompare(b.name, "es");
  return areas
    .filter((area) => area.parentId === null)
    .sort(byName)
    .map((area) => ({
      area,
      subareas: areas.filter((candidate) => candidate.parentId === area.id).sort(byName),
    }));
}
