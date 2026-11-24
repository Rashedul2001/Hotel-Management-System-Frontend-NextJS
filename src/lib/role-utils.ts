import type { NavGroup, NavItem, NavSubItem } from "@/types/pms-navigation";
import { ROLES } from "@/lib/roles";

/**
 * Checks whether a single submenu item is accessible based on user roles.
 */
export function isSubItemAccessible(
  item: NavSubItem,
  userRoles: string[]
): boolean {
  if (item.disabled) return false;

  // SuperAdmin and Admin have unrestricted access to all PMS subitems
  if (userRoles.includes(ROLES.SUPER_ADMIN) || userRoles.includes(ROLES.ADMIN)) {
    return true;
  }

  // If item explicitly defines allowed roles, verify user has at least one
  if (item.roles && item.roles.length > 0) {
    return item.roles.some((r) => userRoles.includes(r));
  }

  return true;
}

/**
 * Checks whether a navigation item (and its children) is accessible,
 * returning a filtered copy with only accessible children.
 */
export function filterAccessibleNavItem(
  item: NavItem,
  userRoles: string[]
): NavItem | null {
  if (item.disabled) return null;

  // SuperAdmin and Admin have unrestricted access
  if (userRoles.includes(ROLES.SUPER_ADMIN) || userRoles.includes(ROLES.ADMIN)) {
    return item;
  }

  // If item defines allowed roles, check user's roles
  if (item.roles && item.roles.length > 0) {
    const hasRole = item.roles.some((r) => userRoles.includes(r));
    if (!hasRole) {
      return null;
    }
  }

  // Filter children if present
  if (item.children && item.children.length > 0) {
    const accessibleChildren = item.children.filter((child) =>
      isSubItemAccessible(child, userRoles)
    );

    if (accessibleChildren.length === 0) {
      if (!item.href) {
        return null;
      }
      return {
        ...item,
        children: undefined,
      };
    }

    return {
      ...item,
      children: accessibleChildren,
    };
  }

  return item;
}

/**
 * Filters navigation groups to only include accessible groups and items.
 */
export function filterAccessibleNavigation(
  groups: NavGroup[],
  userRoles: string[]
): NavGroup[] {
  // SuperAdmin and Admin have full access to all groups
  if (userRoles.includes(ROLES.SUPER_ADMIN) || userRoles.includes(ROLES.ADMIN)) {
    return groups;
  }

  return groups
    .map((group) => {
      // Check group-level roles
      if (group.roles && group.roles.length > 0) {
        const hasRole = group.roles.some((r) => userRoles.includes(r));
        if (!hasRole) {
          return null;
        }
      }

      const accessibleItems = group.items
        .map((item) => filterAccessibleNavItem(item, userRoles))
        .filter((item): item is NavItem => item !== null);

      if (accessibleItems.length === 0) {
        return null;
      }

      return {
        ...group,
        items: accessibleItems,
      };
    })
    .filter((group): group is NavGroup => group !== null);
}
