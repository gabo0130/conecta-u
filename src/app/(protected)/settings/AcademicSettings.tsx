"use client";

import { type ReactNode, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type {
  Department,
  DepartmentPayload,
  Faculty,
  KnowledgeArea,
  KnowledgeAreaPayload,
  NamedPayload,
  Program,
  ResearchGroup,
  ResearchGroupPayload,
} from "@/apis/interfaces/catalogs";
import { Badge, Button, Card, Select } from "@/components/atoms";
import { LoadingState, RowActions } from "@/components/molecules";
import {
  DepartmentModal,
  FacultyModal,
  KnowledgeAreaModal,
  ProgramModal,
  ResearchGroupModal,
} from "@/components/organisms";
import { useAdminCatalog } from "@/modules/admin/hooks/useAdminCatalog/useAdminCatalog";
import { useAdminPrograms } from "@/modules/admin/hooks/useAdminPrograms/useAdminPrograms";
import { academicStructureRequest } from "@/modules/catalogs/hooks/useAcademicStructure/useAcademicStructure";
import { knowledgeAreasRequest } from "@/modules/catalogs/hooks/useKnowledgeAreasCatalog/useKnowledgeAreasCatalog";
import { RESEARCH_GROUP_TYPE_LABEL } from "@/modules/catalogs/utils/academic-structure";
import styles from "./settings.module.css";

type ModalState<T> = { entry?: T; readOnly?: boolean } | null;

type AcademicSection = "faculties" | "departments" | "programs" | "groups";

/** Orden de carga: cada nivel se crea dentro del anterior. */
const ACADEMIC_SECTIONS: { value: AcademicSection; label: string }[] = [
  { value: "faculties", label: "Facultades" },
  { value: "departments", label: "Departamentos" },
  { value: "programs", label: "Programas" },
  { value: "groups", label: "Grupos y semilleros" },
];

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, "es");

function StatusBadge({ active }: { active: boolean }) {
  return (
    <Badge tone={active ? "green" : "gray"} dot>
      {active ? "Activo" : "Inactivo"}
    </Badge>
  );
}

/** Tabla de una sección del catálogo: encabezado con «Crear», filtro opcional y filas. */
function CatalogTable<T extends { id: string; name: string; active: boolean }>({
  title,
  createLabel,
  onCreate,
  filter,
  isLoading,
  error,
  rows,
  columns,
  onOpen,
  emptyMessage,
}: {
  title: string;
  createLabel: string;
  onCreate: () => void;
  filter?: ReactNode;
  isLoading: boolean;
  error: string;
  rows: T[];
  columns: { header: string; cell: (row: T) => ReactNode }[];
  onOpen: (row: T, readOnly: boolean) => void;
  emptyMessage: string;
}) {
  return (
    <Card padding={0}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <Button leftIcon={<Plus size={16} />} size="sm" onClick={onCreate}>
          {createLabel}
        </Button>
      </div>
      {filter ? <div className={styles.filters}>{filter}</div> : null}
      {isLoading ? <LoadingState message="Cargando…" /> : null}
      {!isLoading && error ? <p className={styles.state}>{error}</p> : null}
      {!isLoading && !error && rows.length === 0 ? <p className={styles.state}>{emptyMessage}</p> : null}
      {!isLoading && !error && rows.length > 0 ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                {columns.map((column) => (
                  <th key={column.header}>{column.header}</th>
                ))}
                <th>Estado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={styles.row} onClick={() => onOpen(row, true)}>
                  <td>{row.name}</td>
                  {columns.map((column) => (
                    <td key={column.header} className={styles.muted}>
                      {column.cell(row)}
                    </td>
                  ))}
                  <td>
                    <StatusBadge active={row.active} />
                  </td>
                  <td className={styles.editCol}>
                    <RowActions
                      name={row.name}
                      editTooltip="Editar nombre, nivel superior o estado"
                      onView={() => onOpen(row, true)}
                      onEdit={() => onOpen(row, false)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}

function FilterSelect({
  label,
  allLabel,
  items,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  items: { id: string; name: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      label={label}
      options={[{ value: "", label: allLabel }, ...items.map((item) => ({ value: item.id, label: item.name }))]}
      value={value}
      onValueChange={onChange}
    />
  );
}

/**
 * v2.3 (F1, RF12): Facultad → Departamento → Programa → Grupo de investigación o Semillero. Cada
 * nivel se crea dentro de su superior, así que las secciones van en pestañas numeradas en ese
 * orden de carga; los selects de los modales van en cascada.
 */
export function AcademicStructureSettings() {
  const invalidates = [academicStructureRequest];
  const faculties = useAdminCatalog<Faculty, NamedPayload>({
    path: "faculties",
    key: "faculties",
    errorMessage: "No se pudieron cargar las facultades.",
    invalidates,
  });
  const departments = useAdminCatalog<Department, DepartmentPayload>({
    path: "departments",
    key: "departments",
    errorMessage: "No se pudieron cargar los departamentos.",
    invalidates,
  });
  const groups = useAdminCatalog<ResearchGroup, ResearchGroupPayload>({
    path: "research-groups",
    key: "researchGroups",
    errorMessage: "No se pudieron cargar los grupos y semilleros.",
    invalidates,
  });
  const programs = useAdminPrograms();

  const [facultyModal, setFacultyModal] = useState<ModalState<Faculty>>(null);
  const [departmentModal, setDepartmentModal] = useState<ModalState<Department>>(null);
  const [programModal, setProgramModal] = useState<ModalState<Program>>(null);
  const [groupModal, setGroupModal] = useState<ModalState<ResearchGroup>>(null);
  const [departmentFaculty, setDepartmentFaculty] = useState("");
  const [programFaculty, setProgramFaculty] = useState("");
  const [groupProgram, setGroupProgram] = useState("");
  const [section, setSection] = useState<AcademicSection>("faculties");

  const facultyName = useMemo(
    () => new Map(faculties.items.map((faculty) => [faculty.id, faculty.name])),
    [faculties.items],
  );
  const departmentById = useMemo(
    () => new Map(departments.items.map((department) => [department.id, department])),
    [departments.items],
  );
  const programName = useMemo(
    () => new Map(programs.programs.map((program) => [program.id, program.name])),
    [programs.programs],
  );
  const facultyOfProgram = (program: Program) =>
    facultyName.get(departmentById.get(program.departmentId ?? "")?.facultyId ?? "") ?? "—";

  const sortedFaculties = [...faculties.items].sort(byName);
  const sortedPrograms = [...programs.programs].sort(byName);
  const counts: Record<AcademicSection, number> = {
    faculties: faculties.items.length,
    departments: departments.items.length,
    programs: programs.programs.length,
    groups: groups.items.length,
  };

  return (
    <>
      <div className={styles.steps} role="tablist" aria-label="Estructura académica">
        {ACADEMIC_SECTIONS.map((item, index) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={section === item.value}
            className={[styles.step, section === item.value ? styles.stepActive : ""].filter(Boolean).join(" ")}
            onClick={() => setSection(item.value)}
          >
            <span className={styles.stepNumber}>{index + 1}</span>
            {item.label}
            <span className={styles.stepCount}>{counts[item.value]}</span>
          </button>
        ))}
      </div>
      <p className={styles.stepsHint}>
        Carga en este orden: cada nivel se crea dentro del anterior (facultad → departamento → programa → grupo o
        semillero).
      </p>

      {section === "faculties" ? (
        <CatalogTable
          title="Facultades"
          createLabel="Crear facultad"
          onCreate={() => setFacultyModal({})}
          isLoading={faculties.isLoading}
          error={faculties.error}
          rows={sortedFaculties}
          columns={[
            {
              header: "Departamentos",
              cell: (faculty) => departments.items.filter((d) => d.facultyId === faculty.id).length,
            },
          ]}
          onOpen={(entry, readOnly) => setFacultyModal({ entry, readOnly })}
          emptyMessage="Aún no hay facultades."
        />
      ) : null}

      {section === "departments" ? (
        <CatalogTable
          title="Departamentos"
          createLabel="Crear departamento"
          onCreate={() => setDepartmentModal({})}
          filter={
            <FilterSelect
              label="Facultad"
              allLabel="Todas las facultades"
              items={sortedFaculties}
              value={departmentFaculty}
              onChange={setDepartmentFaculty}
            />
          }
          isLoading={departments.isLoading}
          error={departments.error}
          rows={departments.items.filter((d) => !departmentFaculty || d.facultyId === departmentFaculty).sort(byName)}
          columns={[{ header: "Facultad", cell: (department) => facultyName.get(department.facultyId) ?? "—" }]}
          onOpen={(entry, readOnly) => setDepartmentModal({ entry, readOnly })}
          emptyMessage="Ningún departamento coincide con el filtro."
        />
      ) : null}

      {section === "programs" ? (
        <CatalogTable
          title="Programas académicos"
          createLabel="Crear programa"
          onCreate={() => setProgramModal({})}
          filter={
            <FilterSelect
              label="Facultad"
              allLabel="Todas las facultades"
              items={sortedFaculties}
              value={programFaculty}
              onChange={setProgramFaculty}
            />
          }
          isLoading={programs.isLoading}
          error={programs.error}
          rows={sortedPrograms.filter(
            (program) =>
              !programFaculty || departmentById.get(program.departmentId ?? "")?.facultyId === programFaculty,
          )}
          columns={[
            { header: "Código", cell: (program) => program.code },
            {
              header: "Departamento",
              cell: (program) => departmentById.get(program.departmentId ?? "")?.name ?? "Sin departamento",
            },
            { header: "Facultad", cell: facultyOfProgram },
          ]}
          onOpen={(entry, readOnly) => setProgramModal({ entry, readOnly })}
          emptyMessage="Ningún programa coincide con el filtro."
        />
      ) : null}

      {section === "groups" ? (
        <CatalogTable
          title="Grupos de investigación y semilleros"
          createLabel="Crear grupo o semillero"
          onCreate={() => setGroupModal({})}
          filter={
            <FilterSelect
              label="Programa"
              allLabel="Todos los programas"
              items={sortedPrograms}
              value={groupProgram}
              onChange={setGroupProgram}
            />
          }
          isLoading={groups.isLoading}
          error={groups.error}
          rows={groups.items.filter((group) => !groupProgram || group.programId === groupProgram).sort(byName)}
          columns={[
            { header: "Tipo", cell: (group) => RESEARCH_GROUP_TYPE_LABEL[group.type] },
            { header: "Programa", cell: (group) => programName.get(group.programId) ?? "—" },
          ]}
          onOpen={(entry, readOnly) => setGroupModal({ entry, readOnly })}
          emptyMessage="Ningún grupo o semillero coincide con el filtro."
        />
      ) : null}

      {facultyModal ? (
        <FacultyModal
          entry={facultyModal.entry}
          readOnly={facultyModal.readOnly}
          onSave={(payload) =>
            facultyModal.entry ? faculties.update(facultyModal.entry.id, payload) : faculties.create(payload)
          }
          onClose={() => setFacultyModal(null)}
        />
      ) : null}
      {departmentModal ? (
        <DepartmentModal
          faculties={faculties.items}
          entry={departmentModal.entry}
          readOnly={departmentModal.readOnly}
          onSave={(payload) =>
            departmentModal.entry
              ? departments.update(departmentModal.entry.id, payload)
              : departments.create(payload)
          }
          onClose={() => setDepartmentModal(null)}
        />
      ) : null}
      {programModal ? (
        <ProgramModal
          program={programModal.entry}
          readOnly={programModal.readOnly}
          faculties={faculties.items}
          departments={departments.items}
          onCreate={programs.createProgram}
          onUpdate={(payload) => programs.updateProgram(programModal.entry!.id, payload)}
          onClose={() => setProgramModal(null)}
        />
      ) : null}
      {groupModal ? (
        <ResearchGroupModal
          faculties={faculties.items}
          departments={departments.items}
          programs={programs.programs}
          entry={groupModal.entry}
          readOnly={groupModal.readOnly}
          onSave={(payload) =>
            groupModal.entry ? groups.update(groupModal.entry.id, payload) : groups.create(payload)
          }
          onClose={() => setGroupModal(null)}
        />
      ) : null}
    </>
  );
}

/** v2.3 (F2, RF12): áreas de conocimiento con la clasificación OCDE (área y subárea). */
export function KnowledgeAreasSettings() {
  const areas = useAdminCatalog<KnowledgeArea, KnowledgeAreaPayload>({
    path: "knowledge-areas",
    key: "knowledgeAreas",
    errorMessage: "No se pudieron cargar las áreas de conocimiento.",
    invalidates: [knowledgeAreasRequest],
  });
  const [modal, setModal] = useState<ModalState<KnowledgeArea>>(null);
  const [parent, setParent] = useState("");
  const mainAreas = areas.items.filter((area) => area.parentId === null).sort(byName);
  const nameOf = new Map(areas.items.map((area) => [area.id, area.name]));
  // Cada área principal seguida de sus subáreas.
  const rows = mainAreas
    .filter((area) => !parent || area.id === parent)
    .flatMap((area) => [area, ...areas.items.filter((sub) => sub.parentId === area.id).sort(byName)]);

  return (
    <>
      <CatalogTable
        title="Áreas de conocimiento"
        createLabel="Crear área"
        onCreate={() => setModal({})}
        filter={
          <FilterSelect
            label="Área principal"
            allLabel="Todas las áreas"
            items={mainAreas}
            value={parent}
            onChange={setParent}
          />
        }
        isLoading={areas.isLoading}
        error={areas.error}
        rows={rows}
        columns={[
          {
            header: "Nivel",
            cell: (area) => (area.parentId ? `Subárea de ${nameOf.get(area.parentId) ?? "—"}` : "Área principal"),
          },
        ]}
        onOpen={(entry, readOnly) => setModal({ entry, readOnly })}
        emptyMessage="Aún no hay áreas de conocimiento."
      />
      {modal ? (
        <KnowledgeAreaModal
          areas={areas.items}
          entry={modal.entry}
          readOnly={modal.readOnly}
          onSave={(payload) => (modal.entry ? areas.update(modal.entry.id, payload) : areas.create(payload))}
          onClose={() => setModal(null)}
        />
      ) : null}
    </>
  );
}
