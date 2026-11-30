"use client";

import { useState } from "react";
import type {
  CreateProgramPayload,
  Department,
  Faculty,
  Program,
  UpdateProgramPayload,
} from "@/apis/interfaces/catalogs";
import { getErrorMessage } from "@/utils/get-error-message";
import { notify } from "@/utils/notify";
import { Checkbox, Input, Modal } from "../../atoms";
import { DepartmentCascade } from "../CatalogModals/CatalogModals";

type ProgramModalProps = {
  /** Sin programa, el modal crea uno; con programa, lo edita. */
  program?: Program;
  /** v2.3 (F1): el programa se crea en un departamento de una facultad. */
  faculties: Faculty[];
  departments: Department[];
  onCreate: (payload: CreateProgramPayload) => Promise<unknown>;
  onUpdate: (payload: UpdateProgramPayload) => Promise<unknown>;
  onClose: () => void;
  /** Modo vista: el mismo formulario con todo deshabilitado. */
  readOnly?: boolean;
};

export function ProgramModal({
  program,
  faculties,
  departments,
  onCreate,
  onUpdate,
  onClose,
  readOnly = false,
}: ProgramModalProps) {
  const initialDepartment = departments.find((department) => department.id === program?.departmentId);
  const [code, setCode] = useState(program?.code ?? "");
  const [name, setName] = useState(program?.name ?? "");
  const [facultyId, setFacultyId] = useState(initialDepartment?.facultyId ?? "");
  const [departmentId, setDepartmentId] = useState(initialDepartment?.id ?? "");
  const [active, setActive] = useState(program?.active !== false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("El nombre debe tener al menos 2 caracteres.");
      return;
    }
    if (!program && code.trim().length < 2) {
      setError("El código debe tener al menos 2 caracteres.");
      return;
    }
    if (!departmentId) {
      setError("Elige la facultad y el departamento del programa.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      if (program) {
        await onUpdate({ name: trimmedName, departmentId, active });
      } else {
        await onCreate({ code: code.trim(), name: trimmedName, departmentId });
      }
      onClose();
      void notify.success(program ? "El programa se actualizó." : `El programa "${trimmedName}" quedó creado.`);
    } catch (err) {
      void notify.error(getErrorMessage(err, "No se pudo guardar el programa. Intenta nuevamente."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      readOnly={readOnly}
      title={readOnly ? "Detalle del programa" : program ? "Editar programa" : "Crear programa"}
      onClose={onClose}
      isSubmitting={isSubmitting}
      error={error}
      onSubmit={() => void handleSubmit()}
    >
      <DepartmentCascade
        faculties={faculties}
        departments={departments}
        facultyId={facultyId}
        departmentId={departmentId}
        onFacultyChange={setFacultyId}
        onDepartmentChange={setDepartmentId}
        disabled={readOnly}
      />
      {!program ? (
        <Input label="Código" maxLength={20} value={code} onChange={(event) => setCode(event.target.value)} />
      ) : null}
      <Input label="Nombre" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
      {program ? (
        <Checkbox label="Activo" checked={active} onChange={(event) => setActive(event.target.checked)} />
      ) : null}
    </Modal>
  );
}
