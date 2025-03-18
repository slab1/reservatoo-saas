
// This file is maintained for backward compatibility
// It re-exports the API modules from the new structure
import api from '@/api';

export * from '@/api/types';
export { authApi } from '@/api/auth';
export { profileApi } from '@/api/profile';
export { restaurantApi } from '@/api/restaurant';
export { locationApi } from '@/api/location';
export { tableApi } from '@/api/table';
export { menuCategoryApi } from '@/api/menuCategory';
export { menuItemApi } from '@/api/menuItem';
export { reservationApi } from '@/api/reservation';
export { userRoleApi } from '@/api/userRole';

export default api;
