import type { IdentificationPayload } from "./collaborator";

export type UserRole = "LIDER" | "COLABORADOR" | "ADMIN";

export interface MenuItem {
  id: string;
  label: string;
  path?: string;
  icon?: string;
  description?: string;
  isActive?: boolean;
  permissions?: string[];
  children?: MenuItem[];
}

export interface UserWithMenu {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  menu: MenuItem[];
}

export interface LoginSuccessResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: UserWithMenu;
}

// El registro público solo admite estos roles; ADMIN lo gestiona el backend.
export type RegisterRole = "LIDER" | "COLABORADOR";
export type PersonType = "ESTUDIANTE" | "DOCENTE";

/** La persona de la cuenta (v2.1: toda cuenta, de cualquier rol, queda vinculada a una persona). */
export interface AccountPersonPayload extends IdentificationPayload {
  firstName: string;
  lastName: string;
  personType: PersonType;
  programId: string;
  /** Autorización de tratamiento de datos (Ley 1581); el backend guarda también la fecha. */
  dataConsent?: boolean;
}

/** En el registro público la persona declara además que su información es verídica (v2.2, E2). */
export interface RegisterCollaboratorPayload extends AccountPersonPayload {
  truthfulnessDeclared: true;
  /** v2.3 (F1): semillero o grupo del catálogo de su programa. */
  researchGroupId?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: RegisterRole;
  collaborator: RegisterCollaboratorPayload;
}

export interface RegisterResponse {
  id: string;
  fullName: string;
  email: string;
  role: RegisterRole;
}

export interface RefreshResponse {
  access_token: string;
  expires_in: number;
}

export interface LogoutResponse {
  message: string;
}
