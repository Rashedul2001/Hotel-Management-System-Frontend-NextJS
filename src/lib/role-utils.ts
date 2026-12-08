import type { NavGroup, NavItem, NavSubItem } from "@/types/pms-navigation";
import { PMS_MANAGER_ROLES, ROLES } from "@/lib/roles";

export function isAdminRole(userRoles: string[]): boolean {
  return userRoles.includes(ROLES.SUPER_ADMIN) || userRoles.includes(ROLES.ADMIN);
}

export function isManagerRole(userRoles: string[]): boolean {
  return PMS_MANAGER_ROLES.some((r) => userRoles.includes(r));
}

function normalizeScopeText(
  userDepartment?: string | null,
  userDepartmentScope?: string | null
): string {
  const scope = (userDepartmentScope ?? "").trim().toLowerCase();
  if (scope && scope !== "general") {
    return scope;
  }
  return (userDepartment ?? "").trim().toLowerCase();
}

export function getDefaultPmsHomeRoute(
  userRoles: string[],
  userDepartment?: string | null,
  userDepartmentScope?: string | null
): string {
  if (isAdminRole(userRoles)) {
    return "/pms/dashboard";
  }

  if (userRoles.includes(ROLES.FINANCE_MANAGER)) {
    return "/pms/finance";
  }

  if (userRoles.includes(ROLES.RESTAURANT_MANAGER)) {
    return "/pms/room-service";
  }

  if (userRoles.includes(ROLES.FRONT_DESK_MANAGER)) {
    return "/pms/front-desk";
  }

  if (userRoles.includes(ROLES.HOTEL_SERVICE_MANAGER)) {
    return "/pms/housekeeping";
  }

  const dept = normalizeScopeText(userDepartment, userDepartmentScope);
  if (dept) {
    if (dept === "frontdesk" || dept.includes("front") || dept.includes("concierge") || dept.includes("reception")) {
      return "/pms/front-desk";
    }
    if (dept === "maintenance" || dept.includes("maintenance") || dept.includes("engineering")) {
      return "/pms/maintenance";
    }
    if (dept === "housekeeping" || dept === "hotelservice" || dept.includes("housekeeping") || dept.includes("hotel service") || dept.includes("hotelservice")) {
      return "/pms/housekeeping";
    }
    if (dept === "restaurant" || dept.includes("restaurant") || dept.includes("food") || dept.includes("kitchen") || dept.includes("beverage") || dept.includes("f&b")) {
      return "/pms/room-service";
    }
    if (dept === "finance" || dept.includes("finance") || dept.includes("account")) {
      return "/pms/finance";
    }
  }

  return "/pms/notifications";
}

export function matchesDepartmentScopes(
  userRoles: string[],
  userDepartment?: string | null,
  requiredScopes?: readonly string[],
  userDepartmentScope?: string | null
): boolean {
  if (isAdminRole(userRoles)) return true;
  if (!requiredScopes || requiredScopes.length === 0) return true;

  // Department Managers strictly own their functional scopes (not cross-department scopes)
  const managerScopes: string[] = [];
  if (userRoles.includes(ROLES.FRONT_DESK_MANAGER)) managerScopes.push("frontdesk");
  if (userRoles.includes(ROLES.HOTEL_SERVICE_MANAGER)) managerScopes.push("housekeeping", "maintenance", "hotelservice");
  if (userRoles.includes(ROLES.RESTAURANT_MANAGER)) managerScopes.push("restaurant");
  if (userRoles.includes(ROLES.FINANCE_MANAGER)) managerScopes.push("finance");
  if (managerScopes.length > 0) {
    return requiredScopes.some((scope) => managerScopes.includes(scope.toLowerCase()));
  }

  // Operational Staff must belong to one of the matching department scopes
  const dept = normalizeScopeText(userDepartment, userDepartmentScope);
  if (!dept) return false;

  return requiredScopes.some((scope) => {
    const s = scope.toLowerCase();
    if (s === "frontdesk") {
      return dept === "frontdesk" || dept.includes("front") || dept.includes("concierge") || dept.includes("reception");
    }
    if (s === "housekeeping") {
      return dept === "housekeeping" || dept.includes("housekeeping");
    }
    if (s === "maintenance") {
      return dept === "maintenance" || dept.includes("maintenance") || dept.includes("engineering");
    }
    if (s === "hotelservice") {
      return dept === "hotelservice" || dept.includes("hotel service") || dept.includes("hotelservice");
    }
    if (s === "restaurant") {
      return dept === "restaurant" || dept.includes("restaurant") || dept.includes("food") || dept.includes("kitchen") || dept.includes("beverage") || dept.includes("f&b");
    }
    if (s === "finance") {
      return dept === "finance" || dept.includes("finance") || dept.includes("account");
    }
    return dept === s || dept.includes(s) || s.includes(dept);
  });
}

export function isSubItemAccessible(
  item: NavSubItem,
  userRoles: string[],
  userDepartment?: string | null,
  userDepartmentScope?: string | null
): boolean {
  if (item.disabled) return false;
  if (isAdminRole(userRoles)) return true;

  if (item.roles && item.roles.length > 0) {
    if (!item.roles.some((r) => userRoles.includes(r))) {
      return false;
    }
  }

  return matchesDepartmentScopes(userRoles, userDepartment, item.departmentScopes, userDepartmentScope);
}

export function filterAccessibleNavItem(
  item: NavItem,
  userRoles: string[],
  userDepartment?: string | null,
  userDepartmentScope?: string | null
): NavItem | null {
  if (item.disabled) return null;
  if (isAdminRole(userRoles)) return item;

  if (item.roles && item.roles.length > 0) {
    if (!item.roles.some((r) => userRoles.includes(r))) {
      return null;
    }
  }

  if (!matchesDepartmentScopes(userRoles, userDepartment, item.departmentScopes, userDepartmentScope)) {
    return null;
  }

  if (item.children && item.children.length > 0) {
    const accessibleChildren = item.children.filter((child) =>
      isSubItemAccessible(child, userRoles, userDepartment, userDepartmentScope)
    );

    if (accessibleChildren.length === 0) {
      if (!item.href) return null;
      return { ...item, children: undefined };
    }

    return { ...item, children: accessibleChildren };
  }

  return item;
}

export function filterAccessibleNavigation(
  groups: NavGroup[],
  userRoles: string[],
  userDepartment?: string | null,
  userDepartmentScope?: string | null
): NavGroup[] {
  if (isAdminRole(userRoles)) return groups;

  return groups
    .map((group) => {
      if (group.roles && group.roles.length > 0) {
        if (!group.roles.some((r) => userRoles.includes(r))) {
          return null;
        }
      }

      if (!matchesDepartmentScopes(userRoles, userDepartment, group.departmentScopes, userDepartmentScope)) {
        return null;
      }

      const accessibleItems = group.items
        .map((item) => filterAccessibleNavItem(item, userRoles, userDepartment, userDepartmentScope))
        .filter((item): item is NavItem => item !== null);

      if (accessibleItems.length === 0) {
        return null;
      }

      return { ...group, items: accessibleItems };
    })
    .filter((group): group is NavGroup => group !== null);
}
