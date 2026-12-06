export interface AuthUser {
  id: string;
  fullName: string;
  email: string | null;
  profilePictureUrl: string | null;
  hasPassword?: boolean;
  roles: string[];
  departmentId?: string | null;
  department?: string | null;
  departmentCode?: string | null;
  departmentScope?: string | null;
  staffId?: string | null;
  staffCode?: string | null;
  designationTitle?: string | null;
  providers?: string[];
}
