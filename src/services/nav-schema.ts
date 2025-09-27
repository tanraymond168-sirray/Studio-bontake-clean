

/**
 * @fileOverview Defines the schema for navigation items and provides validation functions.
 * This service helps ensure that all navigation links are correctly structured,
 * preventing runtime errors from missing properties like labels, paths, or icons.
 */
import type { UserRole } from "@/contexts/user-context";
import type { Capabilities } from "@/services/settings";

export type NavItem = {
  label: string;
  href: string;
  icon: any;
  allowedRoles?: UserRole[];
  capabilityId?: keyof Capabilities;
};

/**
 * Iterates through an array of navigation items and checks for missing required properties.
 * @param items - An array of NavItem objects to validate.
 * @returns An array of error messages. If the array is empty, all items are valid.
 */
export function validateNavItems(items: NavItem[]): string[] {
  const errors: string[] = [];

  items.forEach((item, index) => {
    if (!item.label) {
      errors.push(`Item at index ${index} is missing a 'label'.`);
    }
    if (!item.href) {
      errors.push(`Item '${item.label || `at index ${index}`}' is missing a 'href'.`);
    }
    if (!item.icon) {
      errors.push(`Item '${item.label || `at index ${index}`}' is missing an 'icon'.`);
    }
    if (item.allowedRoles && !Array.isArray(item.allowedRoles)) {
        errors.push(`Item '${item.label || `at index ${index}`}' has an invalid 'allowedRoles' property. It must be an array.`);
    }
    if (item.capabilityId && typeof item.capabilityId !== 'string') {
        errors.push(`Item '${item.label || `at index ${index}`}' has an invalid 'capabilityId' property. It must be a string.`);
    }
  });

  return errors;
}

