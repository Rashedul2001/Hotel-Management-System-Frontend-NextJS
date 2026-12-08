"use client";

import Link from "next/link";
import { useAuth } from "@/providers/AuthContext";
import { useAuthModal } from "@/providers/auth-modal-context";
import { getDefaultPmsHomeRoute, matchesDepartmentScopes } from "@/lib/role-utils";
import { PMS_ALL_ROLES } from "@/lib/roles";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: readonly string[];
  allowedDepartmentScopes?: readonly string[];
}

export function RoleGuard({
  children,
  allowedRoles,
  allowedDepartmentScopes,
}: RoleGuardProps) {
  const { user, isLoading, isAuthenticated, hasAnyRole } = useAuth();
  const { openLogin, view } = useAuthModal();

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center p-6" aria-busy="true">
        <p role="status">Checking your access...</p>
      </main>
    );
  }

  const roles = user?.roles ?? [];
  const hasRoleAccess = isAuthenticated && hasAnyRole([...allowedRoles]);
  const hasDeptAccess = matchesDepartmentScopes(
    roles,
    user?.department,
    allowedDepartmentScopes,
    user?.departmentScope
  );

  const canAccess = hasRoleAccess && hasDeptAccess;

  if (!canAccess) {
    const isSignedIn = isAuthenticated;

    return (
      <main className="grid min-h-screen place-items-center p-6">
        <section className="w-full max-w-md space-y-4 text-center" aria-labelledby="access-title">
          <h1 id="access-title" className="text-2xl font-semibold">
            {isSignedIn ? "Access denied" : "Sign in required"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isSignedIn
              ? "Your account or department does not have permission to view this section."
              : "Sign in with an authorized account to continue."}
          </p>
          {isSignedIn ? (
            roles.some((r) => (PMS_ALL_ROLES as readonly string[]).includes(r)) ? (
              <Link
                className="inline-flex rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground"
                href={getDefaultPmsHomeRoute(roles, user?.department, user?.departmentScope)}
              >
                Go to My Workspace
              </Link>
            ) : (
              <Link
                className="inline-flex rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground"
                href="/"
              >
                Back to Home
              </Link>
            )
          ) : (
            <button
              type="button"
              className="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground"
              onClick={() => view !== "login" && openLogin()}
            >
              Sign in
            </button>
          )}
        </section>
      </main>
    );
  }

  return children;
}
