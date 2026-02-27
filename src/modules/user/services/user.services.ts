import {
  FindAllDataInCollectionParams,
  FindOneParams,
} from "@/shared/types/db-types";
import mongoose from "mongoose";
import { BAD_REQUEST, NOT_FOUND } from "../../../constants/httpStatusCode";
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
  private readonly userCrud: BaseService<IUserDocument>;
  private readonly addressCrud: BaseService<IAddressDocument>;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly addressRepository: AddressRepository,
    private readonly deliveryAreaRepository: DeliveryAreaRepository,
  ) {
    this.userCrud = new BaseService<IUserDocument>(userRepository);
    this.addressCrud = new BaseService<IAddressDocument>(addressRepository);
  }

  findUserBydId = async (id: string | mongoose.Types.ObjectId) => {
    return this.userRepository.findById({ id });
  };

  getAllAddress = async (
    userId: string | mongoose.Types.ObjectId,
    sort: Partial<Record<keyof IAddressDocument, 1 | -1>> = {
      isDefault: -1,
      updatedAt: -1,
    },
  ) => {
    return this.addressRepository.findAllDataInCollection({
      filter: { userId },
      options: { sort, lean: true },
    });
  };

  getAddressById = async (id: string | mongoose.Types.ObjectId) => {
    return this.addressRepository.findById({ id });
  };

  getDefaultAddress = async ({
    filter,
    options,
  }: FindOneParams<IAddressDocument>) => {
    return this.addressRepository.findOne({ filter, options });
  };

  createAddress = async (
    addressData: AddressValueType,
    userId: string | mongoose.Types.ObjectId,
  ) => {
    return this.userCrud.withTransaction(
      async (session, registerPostCommit) => {
        if (addressData.isDefault) {
          await this.addressRepository.updateMany({
            filter: { userId, isDefault: true },
            update: { $set: { isDefault: false } },
            options: { session },
          });
        }

        // Use coordinates from frontend map picker (if provided)
        // Convert to the format expected by the model
        const coordinates = addressData.coordinates
          ? {
              latitude: addressData.coordinates.latitude,
              longitude: addressData.coordinates.longitude,
              accuracy: addressData.coordinates.accuracy,
            }
          : { latitude: null, longitude: null, accuracy: undefined };

        const data = {
          ...addressData,
          userId: new mongoose.Types.ObjectId(userId),
          coordinates,
        };

        const address = await this.addressRepository.create(data, session);
        appAssert(address, BAD_REQUEST, "Address not created.");

        const created = address
          ? address.createdAt.getTime() === address.updatedAt.getTime()
          : false;

        return {
          address,
          created,
        };
      },
    );
  };

  setDefaultAddress = async (
    userId: string | mongoose.Types.ObjectId,
    addressId: string,
  ) => {
    await this.addressCrud.updateMany({
      filter: {
        userId,
      },
      update: {
        isDefault: false,
      },
    });

    const update = { isDefault: true };

    const options = {
      new: true,
      lean: true,
    };

    const set_default = await this.addressRepository.findByIdAndUpdate({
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
    return this.deliveryAreaRepository.findAllDataInCollection({
      filter,
      options,
    });
  };

  createDeliveryArea = async (data: DeliveryAreaValueType) => {
    return this.deliveryAreaRepository.create(data);
  };

  updateAddress = async (addressId: string, data: AddressValueType) => {
    // Use coordinates from frontend map picker (if provided)
    const dataWithCoordinates: any = { ...data };

    if (data.coordinates != null) {
      dataWithCoordinates.coordinates = {
        latitude: data.coordinates.latitude,
        longitude: data.coordinates.longitude,
        accuracy: data.coordinates.accuracy,
      };
    } else {
      // Do not modify existing coordinates when not explicitly provided
      delete dataWithCoordinates.coordinates;
    }
    if (data.isDefault === true) {
      return this.addressCrud.withTransaction(async (session) => {
        const existing = await this.addressRepository.findById({
          id: addressId,
          options: { lean: true },
        });
        appAssert(existing, BAD_REQUEST, "Address not found.");

        await this.addressRepository.updateMany({
          filter: { userId: (existing as any).userId, isDefault: true },
          update: { $set: { isDefault: false } },
          options: { session },
        });

        const updated = await this.addressCrud.findByIdAndUpdate({
          id: addressId,
          update: { ...dataWithCoordinates, isDefault: true },
          options: { new: true, runValidators: true, session },
        });
        appAssert(updated, BAD_REQUEST, "Failed to update");

        return updated;
      });
    }

    const options = {
      new: true,
      runValidators: true,
    };

    const updateAddress = await this.addressCrud.findByIdAndUpdate({
      id: addressId,
      update: dataWithCoordinates,
      options,
    });
    appAssert(updateAddress, BAD_REQUEST, "Failed to update");

    return updateAddress;
  };

  deleteAddress = async (addressId: string | mongoose.Types.ObjectId) => {
    const deletedAddress = this.addressCrud.deleteById({ id: addressId });
    appAssert(deletedAddress, NOT_FOUND, "Address not found.");

    return deletedAddress;
  };

  getAllCustomers = async (params: { page: number; limit: number }) => {
    const { page, limit } = params;
    const skip = (page - 1) * limit;

    const [allCustomers, total] = await Promise.all([
      this.userRepository.findAllDataInCollection({
        filter: { role: "customer" },
        options: {
          sort: { createdAt: -1 },
          lean: true,
          select: "_id email verified role createdAt updatedAt",
        },
      }),
      this.userRepository.countDoc({ filter: { role: "customer" } }),
    ]);

    const customers = allCustomers.slice(skip, skip + limit);

    return {
      customers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };
}
