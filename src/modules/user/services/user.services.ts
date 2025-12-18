import { FindAllDataInCollectionParams } from "@/shared/types/db-types";
import mongoose from "mongoose";
import { BAD_REQUEST } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import AddressRepository from "../repository/address.repository";
import DeliveryAreaRepository from "../repository/delivery-area.repository";
import UserRepository from "../repository/user.repository";
import {
  IAddressDocument,
  IDeliveryAreaDocument,
  IUserDocument,
} from "../types/user.types";
import { AddressValueType, DeliveryAreaValueType } from "../user.schema";

export default class UserService {
  private readonly userBaseService = new BaseService<IUserDocument>(
    new UserRepository()
  );

  constructor(
    private readonly userRepository = new UserRepository(),
    private readonly addressRepository = new AddressRepository(),
    private readonly deliveryAreaRepository = new DeliveryAreaRepository()
  ) {}

  findUserBydId = async (id: string | mongoose.Types.ObjectId) => {
    return this.userRepository.findById(id);
  };

  getAllAddress = async (
    userId: string | mongoose.Types.ObjectId,
    sort: Partial<Record<keyof IAddressDocument, 1 | -1>> = {
      isDefault: -1,
      updatedAt: -1,
    }
  ) => {
    return this.addressRepository.getAllAddress(userId, sort);
  };

  getDefaultAddress = async (
    filter: {
      userId: string | mongoose.Types.ObjectId;
      isDefault: boolean;
    },
    options?: { lean?: boolean }
  ) => {
    return this.addressRepository.findOne(filter, options);
  };

  createAddress = async (
    addressData: AddressValueType,
    userId: string | mongoose.Types.ObjectId
  ) => {
    return this.userBaseService.withTransaction(
      async (session, registerPostCommit) => {
        if (addressData.isDefault) {
          await this.addressRepository.updateAddressIsDefaultToFalse(
            { userId: userId, isDefault: true },
            { $set: { isDefault: false } },
            session
          );
        }

        const data = {
          ...addressData,
          userId: new mongoose.Types.ObjectId(userId),
        };

        const address = await this.addressRepository.createAddress(
          data,
          session
        );
        appAssert(address, BAD_REQUEST, "Address not created.");

        const created = address
          ? address.createdAt.getTime() === address.updatedAt.getTime()
          : false;

        return {
          address,
          created,
        };
      }
    );
  };

  setDefaultAddress = async (
    userId: string | mongoose.Types.ObjectId,
    addressId: string
  ) => {
    await this.userBaseService.updateMany(
      { userId: userId },
      { isDefault: false }
    );

    const update = { isDefault: true };

    const options = {
      new: true,
      lean: true,
    };

    const set_default = await this.addressRepository.setDefaultAddress({
      id: addressId,
      update,
      options,
    });

    appAssert(set_default, BAD_REQUEST, "Failed to set the default address.");

    return {
      set_default,
    };
  };

  getAllDeliveryArea = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IDeliveryAreaDocument>) => {
    return this.deliveryAreaRepository.getAllDeliveryArea({ filter, options });
  };

  createDeliveryArea = async (data: DeliveryAreaValueType) => {
    return this.deliveryAreaRepository.createDeliveryArea(data);
  };
}
