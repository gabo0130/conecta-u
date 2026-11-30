import type { PageMeta } from "./pagination";

export interface Program {
  id: string;
  code: string;
  name: string;
  /** En desuso desde v2.3: la facultad sale del departamento. */
  faculty: string | null;
  active: boolean;
  /** v2.3 (F1): departamento del programa (los anteriores a v2.3 quedaron en «Sin departamento»). */
  departmentId: string | null;
}

export interface ProgramsResponse {
  programs: Program[];
}

export interface CreateProgramPayload {
  code: string;
  name: string;
  departmentId: string;
}

export interface UpdateProgramPayload {
  name?: string;
  departmentId?: string;
  active?: boolean;
}

/* ---- v2.3 (F1): Facultad → Departamento → Programa → Grupo de investigación o Semillero ---- */

export interface Faculty {
  id: string;
  name: string;
  active: boolean;
}

export interface Department {
  id: string;
  name: string;
  facultyId: string;
  active: boolean;
}

export type ResearchGroupType = "GRUPO_INVESTIGACION" | "SEMILLERO";

export interface ResearchGroup {
  id: string;
  name: string;
  type: ResearchGroupType;
  programId: string;
  active: boolean;
}

export interface NamedPayload {
  name?: string;
  active?: boolean;
}

export interface DepartmentPayload extends NamedPayload {
  facultyId?: string;
}

export interface ResearchGroupPayload extends NamedPayload {
  type?: ResearchGroupType;
  programId?: string;
}

/** Árbol público de lo activo (`GET /catalogs/academic-structure`), para los selects en cascada. */
export interface AcademicTreeProgram {
  id: string;
  code: string;
  name: string;
  researchGroups: { id: string; name: string; type: ResearchGroupType }[];
}

export interface AcademicTreeDepartment {
  id: string;
  name: string;
  programs: AcademicTreeProgram[];
}

export interface AcademicTreeFaculty {
  id: string;
  name: string;
  departments: AcademicTreeDepartment[];
}

export interface AcademicStructureResponse {
  faculties: AcademicTreeFaculty[];
}

/* ---- v2.3 (F2): áreas de conocimiento (clasificación OCDE) ---- */

export interface KnowledgeArea {
  id: string;
  name: string;
  /** `null`: área principal; con valor, subárea de esa área. */
  parentId: string | null;
  active: boolean;
}

export interface KnowledgeAreasResponse {
  knowledgeAreas: KnowledgeArea[];
}

export interface KnowledgeAreaPayload extends NamedPayload {
  parentId?: string | null;
}

export type SkillType = "CONOCIMIENTO" | "COMPETENCIA" | "HABILIDAD_BLANDA";
export type SkillCategory =
  | "LENGUAJE"
  | "FRAMEWORK"
  | "BASE_DATOS"
  | "NUBE_DEVOPS"
  | "DATOS_IA"
  | "DISENO_UX"
  | "HERRAMIENTA"
  | "METODOLOGIA"
  | "GESTION"
  | "COMUNICACION"
  | "TRABAJO_EQUIPO"
  | "LIDERAZGO"
  | "OTRA";
export type SkillStatus = "ACTIVA" | "PENDIENTE";

export interface Skill {
  id: string;
  name: string;
  type: SkillType;
  category: SkillCategory;
  synonyms: string[];
  status: SkillStatus;
}

export interface SkillsResponse {
  skills: Skill[];
}

export interface ProposeSkillPayload {
  name: string;
  type: SkillType;
  category?: SkillCategory;
}

/* ---- Gestión de catálogos por el ADMIN (RF18) ---- */

export interface AdminCreateSkillPayload {
  name: string;
  type: SkillType;
  category?: SkillCategory;
  synonyms?: string[];
  status?: SkillStatus;
}

export interface UpdateSkillPayload {
  name?: string;
  type?: SkillType;
  category?: SkillCategory;
  synonyms?: string[];
  status?: SkillStatus;
}

export interface AdminSkillsResponse {
  skills: Skill[];
  meta: PageMeta;
}

/** `tags` (lista de palabras clave) y `currency` (valor en pesos) llegan con v2.1 (A6). */
export type TemplateFieldKind = "text" | "textarea" | "number" | "date" | "select" | "tags" | "currency";

export interface TemplateField {
  key: string;
  label: string;
  kind: TemplateFieldKind;
  required: boolean;
  /** Solo `select`. */
  options?: string[];
  /** Solo `tags`: cuántas palabras clave se piden. */
  minItems?: number;
  maxItems?: number;
}

export interface ProjectType {
  id: string;
  code: string;
  name: string;
  templateFields: TemplateField[];
  active: boolean;
}

export interface ProjectTypesResponse {
  projectTypes: ProjectType[];
}

export interface CreateProjectTypePayload {
  code: string;
  name: string;
  templateFields: TemplateField[];
}

export interface UpdateProjectTypePayload {
  name?: string;
  templateFields?: TemplateField[];
  active?: boolean;
}

export interface ProjectCategory {
  id: string;
  name: string;
  active: boolean;
}

export interface ProjectCategoriesResponse {
  projectCategories: ProjectCategory[];
}

export interface CreateProjectCategoryPayload {
  name: string;
}

export interface UpdateProjectCategoryPayload {
  name?: string;
  active?: boolean;
}
