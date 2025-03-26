
import { restaurantBaseApi } from "./base";
import { restaurantLocationApi } from "./location";
import { restaurantGalleryApi } from "./gallery";

/**
 * Combined restaurant API with all operations
 */
const restaurantApi = {
  ...restaurantBaseApi,
  ...restaurantLocationApi,
  ...restaurantGalleryApi
};

export default restaurantApi;
