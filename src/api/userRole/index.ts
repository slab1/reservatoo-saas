
import { getUserRoleById, getAllUserRoles, checkUserHasRoleOrHigher } from "./queries";
import { updateUserRole, createUserRole } from "./mutations";

export const userRoleApi = {
  getByUserId: getUserRoleById,
  updateRole: updateUserRole,
  createRole: createUserRole,
  getAllRoles: getAllUserRoles,
  hasRoleOrHigher: checkUserHasRoleOrHigher,
};

export * from "./types";
