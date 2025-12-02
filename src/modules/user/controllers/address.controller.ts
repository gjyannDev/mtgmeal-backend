import {
  BAD_REQUEST,
  CREATED,
  NOT_FOUND,
  OK,
} from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import AddressModel from "../models/address.model";
import { AddressSchema } from "../user.schema";

export const getAddressesController = catchErrors(async (req, res) => {
  const get_addresss = await AddressModel.find({ userId: req.userId })
    .sort({ isDefault: -1, updatedAt: -1 })
    .lean();

  return res.status(OK).json(get_addresss);
});

export const getDefaultAddressByIdController = catchErrors(async (req, res) => {
  const address = await AddressModel.findOne({
    userId: req.userId,
    isDefault: true,
  }).lean();
  appAssert(address, BAD_REQUEST, "Default address not found.");

  return res.status(OK).json(address);
});

export const createAddressController = catchErrors(async (req, res) => {
  const request_body = AddressSchema.parse(req.body);

  if (request_body.isDefault) {
    await AddressModel.updateMany(
      { userId: req.userId, isDefault: true },
      { $set: { isDefault: false } }
    );
  }

  const data = {
    ...request_body,
    userId: req.userId,
  };

  const address = await AddressModel.create(data);
  appAssert(address, BAD_REQUEST, "Address not created.");

  return res.status(CREATED).json(address);
});

export const setDefaultAddressController = catchErrors(async (req, res) => {
  const { addressId } = req.params;
  appAssert(addressId, NOT_FOUND, "Address ID not found.");

  await AddressModel.updateMany({ userId: req.userId }, { isDefault: false });

  const set_default = await AddressModel.findByIdAndUpdate(
    addressId,
    {
      isDefault: true,
    },
    { new: true }
  ).lean();
  appAssert(set_default, BAD_REQUEST, "Failed to set the default address.");

  return res.status(OK).json(set_default);
});
