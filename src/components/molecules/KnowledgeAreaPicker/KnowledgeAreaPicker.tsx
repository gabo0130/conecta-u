"use client";

import { useId, useMemo, useState } from "react";
import { X } from "lucide-react";
import type { KnowledgeArea } from "@/apis/interfaces/catalogs";
import { groupKnowledgeAreas } from "@/modules/catalogs/utils/academic-structure";
import { Chip, Input } from "../../atoms";
import styles from "./KnowledgeAreaPicker.module.css";

type KnowledgeAreaPickerProps = {
  areas: KnowledgeArea[];
  value: string[];
  onChange: (ids: string[]) => void;
  isLoading?: boolean;
  error?: string;
  max?: number;
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * v2.3 (F2, RF5): áreas de conocimiento asociadas al proyecto. Selección múltiple con búsqueda
 * (sin tildes ni mayúsculas); las elegidas se muestran como chips que se pueden quitar.
 */
export function KnowledgeAreaPicker({ areas, value, onChange, isLoading, error, max = 10 }: KnowledgeAreaPickerProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  const nameOf = useMemo(() => new Map(areas.map((area) => [area.id, area])), [areas]);

  const options = useMemo(() => {
    const term = normalize(query.trim());
    return groupKnowledgeAreas(areas).flatMap(({ area, subareas }) =>
      [area, ...subareas].filter(
        (candidate) =>
          !value.includes(candidate.id) &&
          (!term || normalize(candidate.name).includes(term) || normalize(area.name).includes(term)),
      ),
    );
  }, [areas, query, value]);

  const add = (id: string) => {
    if (value.length >= max) return;
    onChange([...value, id]);
    setQuery("");
  };

  return (
    <div className={styles.root}>
      <Input
        label="Áreas de conocimiento asociadas"
        placeholder={isLoading ? "Cargando áreas…" : "Busca un área o subárea (p. ej. «software», «educación»)"}
        value={query}
        disabled={isLoading}
        error={error}
        helperText={`Elige al menos una (máximo ${max}). Clasificación OCDE.`}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listId}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
        }}
      />
      {isOpen && options.length > 0 && value.length < max ? (
        <ul id={listId} role="listbox" className={styles.list}>
          {options.slice(0, 12).map((area) => (
            <li key={area.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                className={[styles.option, area.parentId ? styles.subarea : styles.area].join(" ")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(area.id)}
              >
                {area.name}
                {area.parentId ? <span className={styles.parent}>{nameOf.get(area.parentId)?.name}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {value.length > 0 ? (
        <div className={styles.chips} aria-label="Áreas elegidas">
          {value.map((id) => (
            <Chip key={id} tone="blue" className={styles.chip}>
              {nameOf.get(id)?.name ?? "Área no disponible"}
              <button
                type="button"
                className={styles.remove}
                aria-label={`Quitar ${nameOf.get(id)?.name ?? "área"}`}
                onClick={() => onChange(value.filter((selected) => selected !== id))}
              >
                <X size={13} />
              </button>
            </Chip>
          ))}
        </div>
      ) : null}
    </div>
  );
}
