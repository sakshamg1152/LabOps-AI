export const ROLE_DASHBOARD_PATHS = {
  administrator: '/dashboard/admin',
  student: '/dashboard/student',
  faculty: '/dashboard/faculty',
  lab_assistant: '/dashboard/lab-assistant',
  technician: '/dashboard/technician',
};

const EQUIPMENT_SCAN_PATH_REGEX = /^\/equipment\/scan\/[0-9a-f]{32}$/;

export function getDashboardPathByRole(role) {
  if (!role || typeof role !== 'string') return null;
  return ROLE_DASHBOARD_PATHS[role] || null;
}

export function getSafeScanRedirectPath(fromLocation) {
  const pathname = fromLocation?.pathname;
  if (!pathname || typeof pathname !== 'string') return null;
  if (EQUIPMENT_SCAN_PATH_REGEX.test(pathname)) {
    return pathname;
  }
  return null;
}

export function formatRoleLabel(role) {
  if (!role || typeof role !== 'string') return 'Unknown Role';
  return role
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
