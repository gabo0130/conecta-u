"use client";

import { useState } from "react";
import type { Skill } from "@/apis/interfaces/catalogs";
import type { Deliverable, Project, ProjectPayload } from "@/apis/interfaces/projects";
import { useKnowledgeAreasCatalog } from "@/modules/catalogs/hooks/useKnowledgeAreasCatalog/useKnowledgeAreasCatalog";
import { useProjectCategoriesCatalog } from "@/modules/catalogs/hooks/useProjectCategoriesCatalog/useProjectCategoriesCatalog";
import { useProjectTypesCatalog } from "@/modules/catalogs/hooks/useProjectTypesCatalog/useProjectTypesCatalog";
import { missingRequiredFields,
  tagsCountError, pickTemplateData } from "@/modules/projects/utils/type-data";
import { validateInteger } from "@/modules/collaborator/utils/collaborator-limits";
import { PROJECT_DURATION_MONTHS, PROJECT_ENTITY_MAX_LENGTH } from "@/modules/projects/utils/project-limits";
import { DeliverablesEditor } from "../../molecules/DeliverablesEditor/DeliverablesEditor";
import { KnowledgeAreaPicker } from "../../molecules/KnowledgeAreaPicker/KnowledgeAreaPicker";
import { Button, Card, FormError, FormRow, Input, Select, Textarea } from "../../atoms";
import type { ControlSize } from "../../atoms";
import { DynamicTypeFields } from "../DynamicTypeFields/DynamicTypeFields";
import { SkillPicker } from "../SkillPicker/SkillPicker";
import styles from "./ProjectForm.module.css";

const EMPTY_DELIVERABLES: Deliverable[] = [{ name: "", scope: "" }];

type ProjectFormProps = {
  initial?: Project;
  submitLabel: string;
  isSaving: boolean;
  onSubmit: (payload: ProjectPayload) => void;
  onCancel: () => void;
  /** Tamaño de todos los campos y botones del formulario. */
  size?: ControlSize;
};

export function ProjectForm({ initial, submitLabel, isSaving, onSubmit, onCancel, size }: ProjectFormProps) {
  const { projectTypes, isLoading: isLoadingTypes, error: typesError } = useProjectTypesCatalog();
  const { projectCategories, isLoading: isLoadingCategories, error: categoriesError } = useProjectCategoriesCatalog();
  const { knowledgeAreas, isLoading: isLoadingAreas, error: areasError } = useKnowledgeAreasCatalog();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [objectives, setObjectives] = useState(initial?.objectives ?? "");
  const [executingEntity, setExecutingEntity] = useState(initial?.executingEntity ?? "");
  const [sponsorEntity, setSponsorEntity] = useState(initial?.sponsorEntity ?? "");
  const [durationMonths, setDurationMonths] = useState(initial?.durationMonths?.toString() ?? "");
  const [typeId, setTypeId] = useState(initial?.typeId ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  // v2.3 (F2): áreas de conocimiento asociadas en lugar del programa.
  const [knowledgeAreaIds, setKnowledgeAreaIds] = useState<string[]>(
    () => initial?.knowledgeAreas.map((area) => area.id) ?? [],
  );
  const [typeData, setTypeData] = useState<Record<string, unknown>>(initial?.typeData ?? {});
  const [knownSkills, setKnownSkills] = useState<Skill[]>(initial?.knownSkills ?? []);
  const [deliverables, setDeliverables] = useState<Deliverable[]>(
    initial?.deliverables && initial.deliverables.length > 0 ? initial.deliverables : EMPTY_DELIVERABLES,
  );
  const [validation, setValidation] = useState("");

  // En creación, antes de que el usuario elija, se preselecciona el primer tipo/categoría del catálogo.
  const effectiveTypeId = typeId || (!initial ? (projectTypes[0]?.id ?? "") : "");
  const effectiveCategoryId = categoryId || (!initial ? (projectCategories[0]?.id ?? "") : "");

  const selectedType = projectTypes.find((type) => type.id === effectiveTypeId);

  // Al cambiar de tipo, los campos del tipo anterior se descartan: ya no se ven y el backend los
  // rechaza como desconocidos. Se conservan los que ambos tipos comparten.
  const handleTypeChange = (nextTypeId: string) => {
    const nextType = projectTypes.find((type) => type.id === nextTypeId);
    setTypeId(nextTypeId);
    setTypeData((current) => pickTemplateData(nextType?.templateFields ?? [], current));
  };

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setValidation("El título debe tener al menos 3 caracteres.");
      return;
    }
    if (!summary.trim() || !objectives.trim()) {
      setValidation("El resumen y los objetivos son obligatorios.");
      return;
    }
    // Al crear son obligatorias; un proyecto anterior a v2.2 se puede editar sin completarlas.
    const requiresEntities = !initial || initial.executingEntity !== null || initial.durationMonths !== null;
    if (requiresEntities && !executingEntity.trim()) {
      setValidation("Indica la entidad ejecutora del proyecto.");
      return;
    }
    const durationError = validateInteger(durationMonths, PROJECT_DURATION_MONTHS, {
      label: "La duración (meses)",
      required: requiresEntities,
    });
    if (durationError) {
      setValidation(durationError);
      return;
    }
    if (knowledgeAreaIds.length === 0) {
      setValidation("Elige al menos un área de conocimiento asociada al proyecto.");
      return;
    }
    if (!effectiveTypeId || !effectiveCategoryId || !selectedType) {
      setValidation("Selecciona el tipo y la categoría del proyecto.");
      return;
    }
    const missing = missingRequiredFields(selectedType.templateFields, typeData);
    if (missing.length > 0) {
      setValidation(
        `Completa los campos obligatorios de ${selectedType.name}: ${missing.map((field) => field.label).join(", ")}.`,
      );
      return;
    }
    const tagsError = tagsCountError(selectedType.templateFields, typeData);
    if (tagsError) {
      setValidation(tagsError);
      return;
    }
    const cleanDeliverables = deliverables
      .map((deliverable) => ({ name: deliverable.name.trim(), scope: deliverable.scope.trim() }))
      .filter((deliverable) => deliverable.name && deliverable.scope);
    if (cleanDeliverables.length === 0) {
      setValidation("Agrega al menos un entregable con nombre y alcance.");
      return;
    }
    setValidation("");

    onSubmit({
      title: trimmedTitle,
      summary: summary.trim(),
      objectives: objectives.trim(),
      executingEntity: executingEntity.trim() || undefined,
      // Al editar, vaciar la patrocinadora envía null para que el backend la borre.
      sponsorEntity: sponsorEntity.trim() || (initial ? null : undefined),
      durationMonths: durationMonths.trim() ? Number(durationMonths) : undefined,
      typeId: effectiveTypeId,
      categoryId: effectiveCategoryId,
      knowledgeAreaIds,
      typeData: pickTemplateData(selectedType.templateFields, typeData),
      knownSkillIds: knownSkills.map((skill) => skill.id),
      deliverables: cleanDeliverables,
    });
  };


  return (
    <div data-size={size} className={styles.root}>
      <Card padding={24} className={styles.formCard}>
        <Input
          label="Título del proyecto"
          placeholder="Nombre del proyecto"
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <Textarea
          label="Resumen"
          rows={3}
          placeholder="Describe brevemente el proyecto"
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
        />

        <Textarea
          label="Objetivos"
          rows={3}
          placeholder="¿Qué busca lograr el proyecto?"
          value={objectives}
          onChange={(event) => setObjectives(event.target.value)}
        />

        <FormRow>
          <Input
            label="Entidad ejecutora"
            placeholder="Ej. Universidad Francisco de Paula Santander"
            maxLength={PROJECT_ENTITY_MAX_LENGTH}
            value={executingEntity}
            onChange={(event) => setExecutingEntity(event.target.value)}
          />
          <Input
            label="Entidad patrocinadora (opcional)"
            placeholder="Quién financia o apoya el proyecto"
            maxLength={PROJECT_ENTITY_MAX_LENGTH}
            value={sponsorEntity}
            onChange={(event) => setSponsorEntity(event.target.value)}
          />
        </FormRow>

        <Input
          label="Duración (meses)"
          type="number"
          inputMode="numeric"
          min={PROJECT_DURATION_MONTHS.min}
          max={PROJECT_DURATION_MONTHS.max}
          helperText={`Entre ${PROJECT_DURATION_MONTHS.min} y ${PROJECT_DURATION_MONTHS.max} meses.`}
          value={durationMonths}
          onChange={(event) => setDurationMonths(event.target.value)}
        />

        <FormRow>
          <Select
            label="Tipo de proyecto"
            options={
              isLoadingTypes
                ? [{ value: "", label: "Cargando…" }]
                : projectTypes.map((type) => ({ value: type.id, label: type.name }))
            }
            value={effectiveTypeId}
            onChange={(event) => handleTypeChange(event.target.value)}
            isLoading={isLoadingTypes}
            error={typesError || undefined}
          />
          <Select
            label="Categoría"
            options={
              isLoadingCategories
                ? [{ value: "", label: "Cargando…" }]
                : projectCategories.map((category) => ({ value: category.id, label: category.name }))
            }
            value={effectiveCategoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            isLoading={isLoadingCategories}
            error={categoriesError || undefined}
          />
        </FormRow>

        <KnowledgeAreaPicker
          areas={knowledgeAreas}
          value={knowledgeAreaIds}
          onChange={setKnowledgeAreaIds}
          isLoading={isLoadingAreas}
          error={areasError || undefined}
        />

        {selectedType && selectedType.templateFields.length > 0 ? (
          <DynamicTypeFields
            templateFields={selectedType.templateFields}
            typeData={typeData}
            onChange={setTypeData}
          />
        ) : null}

        <SkillPicker
          label="Competencias técnicas y blandas requeridas por el proyecto"
          mode="multi"
          value={knownSkills}
          onChange={setKnownSkills}
        />

        <DeliverablesEditor value={deliverables} onChange={setDeliverables} />

        {validation ? <FormError>{validation}</FormError> : null}
      </Card>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSaving}>
          Cancelar
        </Button>
        <Button onClick={handleSubmit} disabled={isSaving}>
          {isSaving ? "Guardando…" : submitLabel}
        </Button>
      </div>
    </div>
  );
}
