
import { restaurantBaseApi } from "./base";
import { restaurantLocationApi } from "./location";
import { restaurantGalleryApi } from "./gallery";
import { restaurantPaymentApi } from "./payment";

/**
 * Combined restaurant API with all operations
 */
const restaurantApi = {
  ...restaurantBaseApi,
  ...restaurantLocationApi,
  ...restaurantGalleryApi,
  ...restaurantPaymentApi
};

export default restaurantApi;
