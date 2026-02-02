import { StaffRole } from './types';

export const STAFF_ROLES: { value: StaffRole; label: string }[] = [
  { value: 'restaurant_manager', label: 'Restaurant Manager' },
  { value: 'inventory_manager', label: 'Inventory Manager' },
  { value: 'restaurant_staff', label: 'General Staff' },
  { value: 'chef', label: 'Chef' },
  { value: 'waiter', label: 'Waiter' },
  { value: 'host', label: 'Host' },
  { value: 'bartender', label: 'Bartender' },
  { value: 'cleaner', label: 'Cleaner' },
  { value: 'other', label: 'Other' },
];

export const getRoleLabel = (role: string): string => {
  return STAFF_ROLES.find(r => r.value === role)?.label || role;
};
