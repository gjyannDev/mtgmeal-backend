import { BAD_REQUEST, NOT_FOUND } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import UserService from "../services/user.services";
import { AddressSchema, DeliveryAreaSchema } from "../user.schema";
import response from "@/utils/response.utils";

export default class UserController {
  constructor(private readonly userService: UserService) {}

  getUserController = catchErrors(async (req, res) => {
    appAssert(req.userId, NOT_FOUND, "User ID is required.");

    const user = await this.userService.findUserBydId(req.userId);
    appAssert(user, NOT_FOUND, "User not found");

    return response.ok(res, user.omitPassword());
  });

  getAddressesController = catchErrors(async (req, res) => {
    appAssert(req.userId, NOT_FOUND, "User ID is required.");

    const get_addresss = await this.userService.getAllAddress(req.userId, {
      isDefault: -1,
      updatedAt: -1,
    });
    appAssert(get_addresss, NOT_FOUND, "Failed to get all address.");

    return response.ok(res, get_addresss);
  });

  getDefaultAddressByIdController = catchErrors(async (req, res) => {
    appAssert(req.userId, NOT_FOUND, "User ID is required.");

    const filter = {
      userId: req.userId,
      isDefault: true,
    };

    const options = {
      lean: true,
    };

    const default_address = await this.userService.getDefaultAddress({
      filter,
      options,
    });
    appAssert(default_address, BAD_REQUEST, "Default address not found.");

    return response.ok(res, default_address);
  });

  createAddressController = catchErrors(async (req, res) => {
    const request_body = AddressSchema.parse(req.body);
    const user_id = req.userId;

    appAssert(user_id, NOT_FOUND, "User ID is required.");

    const { address, created } = await this.userService.createAddress(
      request_body,
      user_id,
    );
    logger.info(
      "Processed address creation address=%s created=%d",
      address?.id,
      created,
    );

    return response.created(res, address);
  });

  setDefaultAddressController = catchErrors(async (req, res) => {
    const { addressId } = req.params as { addressId: string };
    appAssert(addressId, NOT_FOUND, "Address ID not found.");

    appAssert(req.userId, NOT_FOUND, "User ID is required.");

    const { set_default } = await this.userService.setDefaultAddress(
      req.userId,
      addressId,
    );

    return response.ok(res, set_default);
  });

  getAllDeliveryAreaController = catchErrors(async (req, res) => {
    const get_area = await this.userService.getAllDeliveryArea({
      filter: {},
      options: {},
    });
    appAssert(get_area, BAD_REQUEST, "Failed to get all of the delivery area.");

    return response.ok(res, get_area);
  });

  createDeliveryAreaController = catchErrors(async (req, res) => {
    const request_body = DeliveryAreaSchema.parse(req.body);

    const create_area = await this.userService.createDeliveryArea(request_body);

    return response.created(res, create_area);
  });

  updateAddressController = catchErrors(async (req, res) => {
    const { addressId } = req.params as { addressId: string };
    const data = req.body;
    appAssert(addressId, NOT_FOUND, "Address ID is Missing.");

    const udpatedAddresss = await this.userService.updateAddress(
      addressId,
      data,
    );

    return response.ok(res, udpatedAddresss);
  });

  deleteAddressController = catchErrors(async (req, res) => {
    const { addressId } = req.query as { addressId: string };
    appAssert(addressId, NOT_FOUND, "Address ID is Missing.");

    const deletedAddress = await this.userService.deleteAddress(addressId);

    return response.ok(res, deletedAddress);
  });

  getAllCustomersController = catchErrors(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await this.userService.getAllCustomers({ page, limit });

    return response.ok(res, result);
  });
}
