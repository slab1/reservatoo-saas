
import { getReservationsByUserId, getReservationsByLocationId, getReservationById, getAllReservations } from './queries';
import { createReservation, updateReservation, cancelReservation, deleteReservation, updateReservationStatus } from './mutations';
import { subscribeToReservationStatusChanges } from './subscriptions';

export const reservationApi = {
  getByUserId: getReservationsByUserId,
  getByLocationId: getReservationsByLocationId,
  getById: getReservationById,
  getAll: getAllReservations,
  create: createReservation,
  update: updateReservation,
  cancel: cancelReservation,
  delete: deleteReservation,
  updateStatus: updateReservationStatus,
  subscribeToStatusChanges: subscribeToReservationStatusChanges
};
