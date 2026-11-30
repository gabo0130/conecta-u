"use client";

import { type ReactNode, useMemo, useState } from "react";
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
  ResearchGroupType,
} from "@/apis/interfaces/catalogs";
import { RESEARCH_GROUP_TYPE_OPTIONS } from "@/modules/catalogs/utils/academic-structure";
import { getErrorMessage } from "@/utils/get-error-message";
import { notify } from "@/utils/notify";
import { Checkbox, Input, Modal, Select } from "../../atoms";

type Entry = { id: string; name: string; active: boolean };

type CatalogModalProps<P extends NamedPayload> = {
  /** Qué se edita, en singular y con artículo: «la facultad», «el departamento». */
  noun: { article: "el" | "la"; name: string };
  entry?: Entry;
  readOnly?: boolean;
  /** Campos extra (selects del nivel superior, tipo…), arriba del nombre. */
  children?: ReactNode;
  /** Valida los campos extra; devuelve el error o `null`. */
  validate?: () => string | null;
  /** Payload sin el nombre ni el estado (que arma este modal). */
  extraPayload: () => Omit<P, "name" | "active">;
  onSave: (payload: P) => Promise<unknown>;
  onClose: () => void;
  nameMaxLength?: number;
};

/**
 * v2.3 (F1, F2): crear, ver o editar una entrada de un catálogo con nombre y estado. Desactivar un
 * nivel con hijos activos lo rechaza el backend con un mensaje que dice qué hacer.
 */
function CatalogModal<P extends NamedPayload>({
  noun,
  entry,
  readOnly = false,
  children,
  validate,
  extraPayload,
  onSave,
  onClose,
  nameMaxLength = 120,
}: CatalogModalProps<P>) {
  const [name, setName] = useState(entry?.name ?? "");
  const [active, setActive] = useState(entry?.active ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const title = readOnly ? `Detalle de ${noun.article} ${noun.name}` : `${entry ? "Editar" : "Crear"} ${noun.name}`;

  const handleSubmit = async () => {
    const trimmed = name.trim();
    const invalid = trimmed.length < 2 ? "El nombre debe tener al menos 2 caracteres." : (validate?.() ?? null);
    if (invalid) {
      setError(invalid);
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await onSave({ ...extraPayload(), name: trimmed, ...(entry ? { active } : {}) } as P);
      onClose();
      void notify.success(entry ? `Se actualizó ${noun.article} ${noun.name}.` : `"${trimmed}" quedó creado.`);
    } catch (err) {
      void notify.error(getErrorMessage(err, `No se pudo guardar ${noun.article} ${noun.name}. Intenta nuevamente.`));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      readOnly={readOnly}
      title={title}
      onClose={onClose}
      isSubmitting={isSubmitting}
      error={error}
      onSubmit={() => void handleSubmit()}
    >
      {children}
      <Input
        label="Nombre"
        maxLength={nameMaxLength}
        value={name}
        disabled={readOnly}
        onChange={(event) => setName(event.target.value)}
      />
      {entry ? (
        <Checkbox
          label="Activo"
          checked={active}
          disabled={readOnly}
          onChange={(event) => setActive(event.target.checked)}
        />
      ) : null}
    </Modal>
  );
}

type BaseProps<T, P> = {
  entry?: T;
  readOnly?: boolean;
  onSave: (payload: P) => Promise<unknown>;
  onClose: () => void;
};

const activeOptions = <T extends { id: string; name: string; active: boolean }>(items: T[], current?: string) =>
  items
    .filter((item) => item.active || item.id === current)
    .map((item) => ({ value: item.id, label: item.active ? item.name : `${item.name} (inactivo)` }));

export function FacultyModal(props: BaseProps<Faculty, NamedPayload>) {
  return <CatalogModal noun={{ article: "la", name: "facultad" }} extraPayload={() => ({})} {...props} />;
}

export function DepartmentModal({
  faculties,
  ...props
}: BaseProps<Department, DepartmentPayload> & { faculties: Faculty[] }) {
  const [facultyId, setFacultyId] = useState(props.entry?.facultyId ?? "");
  return (
    <CatalogModal<DepartmentPayload>
      noun={{ article: "el", name: "departamento" }}
      validate={() => (facultyId ? null : "Elige la facultad del departamento.")}
      extraPayload={() => ({ facultyId })}
      {...props}
    >
      <Select
        label="Facultad"
        options={[{ value: "", label: "Elige la facultad" }, ...activeOptions(faculties, props.entry?.facultyId)]}
        value={facultyId}
        disabled={props.readOnly}
        onValueChange={setFacultyId}
      />
    </CatalogModal>
  );
}

/** Facultad → departamento en cascada: al cambiar la facultad se limpia el departamento. */
function DepartmentCascade({
  faculties,
  departments,
  facultyId,
  departmentId,
  onFacultyChange,
  onDepartmentChange,
  disabled,
}: {
  faculties: Faculty[];
  departments: Department[];
  facultyId: string;
  departmentId: string;
  onFacultyChange: (id: string) => void;
  onDepartmentChange: (id: string) => void;
  disabled?: boolean;
}) {
  const options = activeOptions(
    departments.filter((department) => department.facultyId === facultyId),
    departmentId,
  );
  return (
    <>
      <Select
        label="Facultad"
        options={[{ value: "", label: "Elige la facultad" }, ...activeOptions(faculties, facultyId)]}
        value={facultyId}
        disabled={disabled}
        onValueChange={(id) => {
          onFacultyChange(id);
          onDepartmentChange("");
        }}
      />
      <Select
        label="Departamento"
        options={[{ value: "", label: facultyId ? "Elige el departamento" : "Primero elige la facultad" }, ...options]}
        value={departmentId}
        disabled={disabled || !facultyId}
        onValueChange={onDepartmentChange}
      />
    </>
  );
}

export function ResearchGroupModal({
  faculties,
  departments,
  programs,
  ...props
}: BaseProps<ResearchGroup, ResearchGroupPayload> & {
  faculties: Faculty[];
  departments: Department[];
  programs: Program[];
}) {
  const initialProgram = programs.find((program) => program.id === props.entry?.programId);
  const initialDepartment = departments.find((department) => department.id === initialProgram?.departmentId);
  const [facultyId, setFacultyId] = useState(initialDepartment?.facultyId ?? "");
  const [departmentId, setDepartmentId] = useState(initialDepartment?.id ?? "");
  const [programId, setProgramId] = useState(props.entry?.programId ?? "");
  const [type, setType] = useState<ResearchGroupType>(props.entry?.type ?? "SEMILLERO");
  const programOptions = useMemo(
    () => activeOptions(programs.filter((program) => program.departmentId === departmentId), programId),
    [programs, departmentId, programId],
  );

  return (
    <CatalogModal<ResearchGroupPayload>
      noun={{ article: "el", name: "grupo o semillero" }}
      nameMaxLength={160}
      validate={() => (programId ? null : "Elige el programa del grupo o semillero.")}
      extraPayload={() => ({ type, programId })}
      {...props}
    >
      <Select
        label="Tipo"
        options={RESEARCH_GROUP_TYPE_OPTIONS}
        value={type}
        disabled={props.readOnly}
        onValueChange={setType}
      />
      <DepartmentCascade
        faculties={faculties}
        departments={departments}
        facultyId={facultyId}
        departmentId={departmentId}
        onFacultyChange={setFacultyId}
        onDepartmentChange={(id) => {
          setDepartmentId(id);
          setProgramId("");
        }}
        disabled={props.readOnly}
      />
      <Select
        label="Programa"
        options={[
          { value: "", label: departmentId ? "Elige el programa" : "Primero elige el departamento" },
          ...programOptions,
        ]}
        value={programId}
        disabled={props.readOnly || !departmentId}
        onValueChange={setProgramId}
      />
    </CatalogModal>
  );
}

export function KnowledgeAreaModal({
  areas,
  ...props
}: BaseProps<KnowledgeArea, KnowledgeAreaPayload> & { areas: KnowledgeArea[] }) {
  const [parentId, setParentId] = useState(props.entry?.parentId ?? "");
  const mainAreas = areas.filter((area) => area.parentId === null && area.id !== props.entry?.id);
  return (
    <CatalogModal<KnowledgeAreaPayload>
      noun={{ article: "el", name: "área de conocimiento" }}
      extraPayload={() => ({ parentId: parentId || null })}
      {...props}
    >
      <Select
        label="Área principal"
        helperText="Déjala vacía para crear un área principal; elige una para crear una subárea."
        options={[{ value: "", label: "Ninguna (área principal)" }, ...activeOptions(mainAreas, parentId)]}
        value={parentId}
        disabled={props.readOnly}
        onValueChange={setParentId}
      />
    </CatalogModal>
  );
}

export { DepartmentCascade };
