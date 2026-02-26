"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
class UserService {
    constructor(userRepository, addressRepository, deliveryAreaRepository) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.deliveryAreaRepository = deliveryAreaRepository;
        this.findUserBydId = async (id) => {
            return this.userRepository.findById({ id });
        };
        this.getAllAddress = async (userId, sort = {
            isDefault: -1,
            updatedAt: -1,
        }) => {
            return this.addressRepository.findAllDataInCollection({
                filter: { userId },
                options: { sort, lean: true },
            });
        };
        this.getAddressById = async (id) => {
            return this.addressRepository.findById({ id });
        };
        this.getDefaultAddress = async ({ filter, options, }) => {
            return this.addressRepository.findOne({ filter, options });
        };
        this.createAddress = async (addressData, userId) => {
            return this.userCrud.withTransaction(async (session, registerPostCommit) => {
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
                    userId: new mongoose_1.default.Types.ObjectId(userId),
                    coordinates,
                };
                const address = await this.addressRepository.create(data, session);
                (0, appAssert_utils_1.default)(address, httpStatusCode_1.BAD_REQUEST, "Address not created.");
                const created = address
                    ? address.createdAt.getTime() === address.updatedAt.getTime()
                    : false;
                return {
                    address,
                    created,
                };
            });
        };
        this.setDefaultAddress = async (userId, addressId) => {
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
            (0, appAssert_utils_1.default)(set_default, httpStatusCode_1.BAD_REQUEST, "Failed to set the default address.");
            return {
                set_default,
            };
        };
        this.getAllDeliveryArea = async ({ filter, options, }) => {
            return this.deliveryAreaRepository.findAllDataInCollection({
                filter,
                options,
            });
        };
        this.createDeliveryArea = async (data) => {
            return this.deliveryAreaRepository.create(data);
        };
        this.updateAddress = async (addressId, data) => {
            // Use coordinates from frontend map picker (if provided)
            const dataWithCoordinates = { ...data };
            if (data.coordinates != null) {
                dataWithCoordinates.coordinates = {
                    latitude: data.coordinates.latitude,
                    longitude: data.coordinates.longitude,
                    accuracy: data.coordinates.accuracy,
                };
            }
            else {
                // Do not modify existing coordinates when not explicitly provided
                delete dataWithCoordinates.coordinates;
            }
            if (data.isDefault === true) {
                return this.addressCrud.withTransaction(async (session) => {
                    const existing = await this.addressRepository.findById({
                        id: addressId,
                        options: { lean: true },
                    });
                    (0, appAssert_utils_1.default)(existing, httpStatusCode_1.BAD_REQUEST, "Address not found.");
                    await this.addressRepository.updateMany({
                        filter: { userId: existing.userId, isDefault: true },
                        update: { $set: { isDefault: false } },
                        options: { session },
                    });
                    const updated = await this.addressCrud.findByIdAndUpdate({
                        id: addressId,
                        update: { ...dataWithCoordinates, isDefault: true },
                        options: { new: true, runValidators: true, session },
                    });
                    (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update");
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
            (0, appAssert_utils_1.default)(updateAddress, httpStatusCode_1.BAD_REQUEST, "Failed to update");
            return updateAddress;
        };
        this.deleteAddress = async (addressId) => {
            const deletedAddress = this.addressCrud.deleteById({ id: addressId });
            (0, appAssert_utils_1.default)(deletedAddress, httpStatusCode_1.NOT_FOUND, "Address not found.");
            return deletedAddress;
        };
        this.getAllCustomers = async (params) => {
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
        this.userCrud = new BaseService_1.default(userRepository);
        this.addressCrud = new BaseService_1.default(addressRepository);
    }
}
exports.default = UserService;
