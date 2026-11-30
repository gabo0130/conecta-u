"use client";

import { useState } from "react";
import type { Collaborator, UpdateCollaboratorPayload } from "@/apis/interfaces/collaborator";
import { useProgramsCatalog } from "@/modules/catalogs/hooks/useProgramsCatalog/useProgramsCatalog";
import {
  optionalInteger,
  PROFILE_URL_MAX_LENGTH,
  SEMESTER,
  validateInteger,
  validateProfileUrl,
} from "@/modules/collaborator/utils/collaborator-limits";
import {
  DATA_CONSENT_LABEL,
  DATA_TREATMENT,
  TRUTHFULNESS_DECLARATION,
  TRUTHFULNESS_LABEL,
  TRUTHFULNESS_REQUIRED,
} from "@/modules/legal/legal-texts";
import { Input, Modal, Select, Textarea } from "../../atoms";
import { LegalCheckbox, ResearchGroupSelect } from "../../molecules";
import { clean, optionalText, useProfileSubmit, type SubmitFn } from "./useProfileSubmit";

type EditProfileModalProps = {
  collaborator: Collaborator;
  onSubmit: SubmitFn<UpdateCollaboratorPayload>;
  onClose: () => void;
};

export function EditProfileModal({ collaborator, onSubmit, onClose }: EditProfileModalProps) {
  const { programs, isLoading: isLoadingPrograms, error: programsError } = useProgramsCatalog();
  const [firstName, setFirstName] = useState(collaborator.firstName);
  const [lastName, setLastName] = useState(collaborator.lastName);
  const [programId, setProgramId] = useState(collaborator.programId);
  const [semester, setSemester] = useState(collaborator.semester?.toString() ?? "");
  // v2.3 (F1): del catálogo del programa; el texto anterior a v2.3 queda solo como referencia.
  const [researchGroupId, setResearchGroupId] = useState(collaborator.researchGroupId ?? "");
  const [summary, setSummary] = useState(collaborator.summary ?? "");
  const [profileUrl, setProfileUrl] = useState(collaborator.profileUrl ?? "");
  const [dataConsent, setDataConsent] = useState(collaborator.dataConsent);
  // v2.2, E2: quien ya declaró la ve marcada; las personas anteriores la aceptan aquí.
  const [truthfulness, setTruthfulness] = useState(collaborator.truthfulnessDeclared);
  const { isSubmitting, error, run, failWith } = useProfileSubmit();

  const handleSubmit = () => {
    if (
      failWith(
        !clean(firstName) || !clean(lastName) ? "Nombres y apellidos son obligatorios." : null,
        validateInteger(semester, SEMESTER, { label: "El semestre", required: false }),
        validateProfileUrl(profileUrl),
        !truthfulness ? TRUTHFULNESS_REQUIRED : null,
      )
    ) {
      return;
    }
    // Los campos opcionales vacíos se envían como null para que se borren (antes quedaba el valor viejo).
    void run(
      () =>
        onSubmit({
          firstName: clean(firstName),
          lastName: clean(lastName),
          programId,
          semester: optionalInteger(semester),
          researchGroupId: researchGroupId || null,
          summary: optionalText(summary),
          profileUrl: optionalText(profileUrl),
          dataConsent,
          truthfulnessDeclared: true,
        }),
      onClose,
      "Tus datos se actualizaron.",
    );
  };

  return (
    <Modal title="Editar perfil" onClose={onClose} isSubmitting={isSubmitting} error={error} onSubmit={handleSubmit}>
      <Input label="Nombres" maxLength={80} value={firstName} onChange={(event) => setFirstName(event.target.value)} />
      <Input label="Apellidos" maxLength={80} value={lastName} onChange={(event) => setLastName(event.target.value)} />
      <Select
        label="Programa"
        options={
          isLoadingPrograms
            ? [{ value: programId, label: "Cargando programas…" }]
            : programs.map((program) => ({ value: program.id, label: program.name }))
        }
        value={programId}
        onChange={(event) => {
          setProgramId(event.target.value);
          setResearchGroupId("");
        }}
        isLoading={isLoadingPrograms}
        error={programsError || undefined}
      />
      <Input
        label="Semestre (opcional)"
        type="number"
        min={SEMESTER.min}
        max={SEMESTER.max}
        helperText="Déjalo vacío si no aplica (docentes)."
        value={semester}
        onChange={(event) => setSemester(event.target.value)}
      />
      <ResearchGroupSelect
        programId={programId}
        value={researchGroupId}
        onChange={setResearchGroupId}
        legacyName={collaborator.researchGroupId ? null : collaborator.researchGroup}
      />
      <Textarea label="Resumen (opcional)" rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} />
      <Input
        label="Enlace de portafolio (opcional)"
        type="url"
        placeholder="https://github.com/tu-usuario"
        helperText="GitHub, portafolio, LinkedIn o CvLAC."
        maxLength={PROFILE_URL_MAX_LENGTH}
        value={profileUrl}
        onChange={(event) => setProfileUrl(event.target.value)}
      />
      <LegalCheckbox
        label={DATA_CONSENT_LABEL}
        href={DATA_TREATMENT.href}
        checked={dataConsent}
        onChange={(event) => setDataConsent(event.target.checked)}
      />
      <LegalCheckbox
        label={TRUTHFULNESS_LABEL}
        href={TRUTHFULNESS_DECLARATION.href}
        checked={truthfulness}
        onChange={(event) => setTruthfulness(event.target.checked)}
      />
    </Modal>
  );
}
