import { UserRole } from '../types';

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  individual: '/user/dashboard',
  business: '/user/dashboard',
  recycler: '/recycler/dashboard',
  collector: '/collector/dashboard',
  admin: '/admin/dashboard',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  individual: 'Individual User',
  business: 'Business Account',
  recycler: 'Authorized Recycler',
  collector: 'Collection Partner',
  admin: 'Platform Admin',
};

export function getDashboardPathForRole(role: UserRole): string {
  return ROLE_DASHBOARD_MAP[role] ?? '/';
}

export function isUserPortalRole(role: UserRole): boolean {
  return role === 'individual' || role === 'business';
}
