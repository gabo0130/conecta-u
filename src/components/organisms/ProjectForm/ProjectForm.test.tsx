import { fireEvent, render, screen } from "@testing-library/react";
import { ProjectForm } from "./ProjectForm";

jest.mock("@/modules/catalogs/hooks/useProjectTypesCatalog/useProjectTypesCatalog", () => ({
  useProjectTypesCatalog: () => ({
    projectTypes: [{ id: "type-1", name: "Investigación", templateFields: [] }],
    isLoading: false,
    error: "",
  }),
}));
jest.mock("@/modules/catalogs/hooks/useProjectCategoriesCatalog/useProjectCategoriesCatalog", () => ({
  useProjectCategoriesCatalog: () => ({
    projectCategories: [{ id: "category-1", name: "Ambiental" }],
    isLoading: false,
    error: "",
  }),
}));
jest.mock("@/modules/catalogs/hooks/useKnowledgeAreasCatalog/useKnowledgeAreasCatalog", () => ({
  useKnowledgeAreasCatalog: () => ({
    knowledgeAreas: [
      { id: "area-1", name: "Ingeniería y tecnología", parentId: null, active: true },
      { id: "area-2", name: "Ingeniería ambiental", parentId: "area-1", active: true },
    ],
    isLoading: false,
    error: "",
  }),
}));
jest.mock("@/modules/catalogs/hooks/useSkillsCatalog/useSkillsCatalog", () => ({
  useSkillsCatalog: () => ({
    skills: [],
    resultsQuery: null,
    failedQuery: null,
    isLoading: false,
    error: "",
    search: jest.fn(),
    proposeSkill: jest.fn(),
  }),
}));

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label.replace(/[()]/g, "\\$&")}`));
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });

function renderForm() {
  const onSubmit = jest.fn();
  render(<ProjectForm submitLabel="Registrar proyecto" isSaving={false} onSubmit={onSubmit} onCancel={jest.fn()} />);
  type("Título del proyecto", "Monitoreo del agua");
  type("Resumen", "Sensores en el río Pamplonita");
  type("Objetivos", "Medir la calidad del agua");
  fireEvent.change(screen.getByLabelText("Nombre del entregable 1"), { target: { value: "Prototipo" } });
  fireEvent.change(screen.getByLabelText("Alcance del entregable 1"), { target: { value: "Primer sensor" } });
  return onSubmit;
}

/** v2.3 (F2): busca y elige un área de conocimiento en el selector. */
function chooseArea(name: string) {
  const search = screen.getByRole("combobox", { name: /Áreas de conocimiento asociadas/ });
  fireEvent.focus(search);
  fireEvent.change(search, { target: { value: name.slice(0, 6) } });
  fireEvent.click(screen.getByRole("option", { name: new RegExp(name) }));
}

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Registrar proyecto" }));

describe("ProjectForm: entidades y duración (v2.2, E5)", () => {
  it("pide la entidad ejecutora y la duración al registrar", () => {
    const onSubmit = renderForm();

    submit();
    expect(screen.getByText("Indica la entidad ejecutora del proyecto.")).toBeInTheDocument();

    type("Entidad ejecutora", "UFPS");
    submit();
    expect(screen.getByText("Falta la duración (meses).")).toBeInTheDocument();

    type("Duración (meses)", "61");
    submit();
    expect(screen.getByText("La duración (meses) debe ser un número entero entre 1 y 60.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("envía ejecutora, duración y la patrocinadora solo si se escribió", () => {
    const onSubmit = renderForm();
    type("Entidad ejecutora", " UFPS ");
    type("Duración (meses)", "12");
    chooseArea("Ingeniería ambiental");

    submit();

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ executingEntity: "UFPS", sponsorEntity: undefined, durationMonths: 12 }),
    );
  });

  it("usa la etiqueta de competencias requeridas por el proyecto", () => {
    renderForm();

    expect(screen.getByText("Competencias técnicas y blandas requeridas por el proyecto")).toBeInTheDocument();
    expect(screen.queryByText(/habilidades técnicas y blandas conocidas/i)).not.toBeInTheDocument();
  });
});

describe("ProjectForm: áreas de conocimiento (v2.3, F2)", () => {
  it("pide al menos un área y envía las elegidas en lugar del programa", () => {
    const onSubmit = renderForm();
    type("Entidad ejecutora", "UFPS");
    type("Duración (meses)", "6");

    submit();
    expect(screen.getByText("Elige al menos un área de conocimiento asociada al proyecto.")).toBeInTheDocument();

    chooseArea("Ingeniería ambiental");
    chooseArea("Ingeniería y tecnología");
    expect(screen.getByLabelText("Quitar Ingeniería ambiental")).toBeInTheDocument();
    submit();

    const payload = onSubmit.mock.calls[0][0];
    expect(payload.knowledgeAreaIds).toEqual(["area-2", "area-1"]);
    expect(payload).not.toHaveProperty("programId");
  });
});
