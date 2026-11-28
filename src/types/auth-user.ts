export interface AuthUser {
  id: string;
  fullName: string;
  email: string | null;
  profilePictureUrl: string | null;
  hasPassword?: boolean;
  roles: string[];
  departmentId?: string | null;
  department?: string | null;
  providers?: string[];
}
