import type { AcademicTreeFaculty, KnowledgeArea } from "@/apis/interfaces/catalogs";
import { findProgramPath, groupKnowledgeAreas, researchGroupsOf } from "./academic-structure";
import { photoFileError } from "@/components/molecules/PhotoField/PhotoField";

const tree: AcademicTreeFaculty[] = [
  {
    id: "f1",
    name: "Ingeniería",
    departments: [
      {
        id: "d1",
        name: "Sistemas",
        programs: [
          {
            id: "p1",
            code: "ISI",
            name: "Ingeniería de Sistemas",
            researchGroups: [{ id: "g1", name: "Semillero de Datos", type: "SEMILLERO" }],
          },
        ],
      },
    ],
  },
];

describe("estructura académica (v2.3, F1)", () => {
  it("encuentra la facultad y el departamento de un programa", () => {
    expect(findProgramPath(tree, "p1")).toMatchObject({ facultyId: "f1", departmentId: "d1" });
    expect(findProgramPath(tree, "otro")).toBeNull();
  });

  it("ofrece solo los semilleros y grupos del programa de la persona", () => {
    expect(researchGroupsOf(tree, "p1").map((group) => group.name)).toEqual(["Semillero de Datos"]);
    expect(researchGroupsOf(tree, undefined)).toEqual([]);
  });
});

describe("áreas de conocimiento (v2.3, F2)", () => {
  it("agrupa cada área principal con sus subáreas en orden alfabético", () => {
    const areas: KnowledgeArea[] = [
      { id: "s2", name: "Sociología", parentId: "a2", active: true },
      { id: "a2", name: "Ciencias sociales", parentId: null, active: true },
      { id: "s1", name: "Derecho", parentId: "a2", active: true },
      { id: "a1", name: "Arte y humanidades", parentId: null, active: true },
    ];

    expect(
      groupKnowledgeAreas(areas).map(({ area, subareas }) => [area.name, subareas.map((sub) => sub.name)]),
    ).toEqual([
      ["Arte y humanidades", []],
      ["Ciencias sociales", ["Derecho", "Sociología"]],
    ]);
  });
});

describe("foto de perfil (v2.3, F3)", () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], "foto", { type });

  it("acepta JPG y PNG de hasta 2 MB", () => {
    expect(photoFileError(file("image/png", 1024))).toBeNull();
    expect(photoFileError(file("image/jpeg", 2 * 1024 * 1024))).toBeNull();
  });

  it("rechaza otros tipos y las que pasan de 2 MB", () => {
    expect(photoFileError(file("application/pdf", 10))).toBe("La foto debe ser una imagen JPG o PNG.");
    expect(photoFileError(file("image/png", 2 * 1024 * 1024 + 1))).toMatch(/2 MB/);
  });
});
