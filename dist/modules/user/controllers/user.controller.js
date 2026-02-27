"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const user_schema_1 = require("../user.schema");
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
class UserController {
    constructor(userService) {
        this.userService = userService;
        this.getUserController = (0, catchError_utils_1.default)(async (req, res) => {
            (0, appAssert_utils_1.default)(req.userId, httpStatusCode_1.NOT_FOUND, "User ID is required.");
            const user = await this.userService.findUserBydId(req.userId);
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
            return response_utils_1.default.ok(res, user.omitPassword());
        });
        this.getAddressesController = (0, catchError_utils_1.default)(async (req, res) => {
            (0, appAssert_utils_1.default)(req.userId, httpStatusCode_1.NOT_FOUND, "User ID is required.");
            const get_addresss = await this.userService.getAllAddress(req.userId, {
                isDefault: -1,
                updatedAt: -1,
            });
            (0, appAssert_utils_1.default)(get_addresss, httpStatusCode_1.NOT_FOUND, "Failed to get all address.");
            return response_utils_1.default.ok(res, get_addresss);
        });
        this.getDefaultAddressByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            (0, appAssert_utils_1.default)(req.userId, httpStatusCode_1.NOT_FOUND, "User ID is required.");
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
            (0, appAssert_utils_1.default)(default_address, httpStatusCode_1.BAD_REQUEST, "Default address not found.");
            return response_utils_1.default.ok(res, default_address);
        });
        this.createAddressController = (0, catchError_utils_1.default)(async (req, res) => {
            const request_body = user_schema_1.AddressSchema.parse(req.body);
            const user_id = req.userId;
            (0, appAssert_utils_1.default)(user_id, httpStatusCode_1.NOT_FOUND, "User ID is required.");
            const { address, created } = await this.userService.createAddress(request_body, user_id);
            logs_utils_1.logger.info("Processed address creation address=%s created=%d", address?.id, created);
            return response_utils_1.default.created(res, address);
        });
        this.setDefaultAddressController = (0, catchError_utils_1.default)(async (req, res) => {
            const { addressId } = req.params;
            (0, appAssert_utils_1.default)(addressId, httpStatusCode_1.NOT_FOUND, "Address ID not found.");
            (0, appAssert_utils_1.default)(req.userId, httpStatusCode_1.NOT_FOUND, "User ID is required.");
            const { set_default } = await this.userService.setDefaultAddress(req.userId, addressId);
            return response_utils_1.default.ok(res, set_default);
        });
        this.getAllDeliveryAreaController = (0, catchError_utils_1.default)(async (req, res) => {
            const get_area = await this.userService.getAllDeliveryArea({
                filter: {},
                options: {},
            });
            (0, appAssert_utils_1.default)(get_area, httpStatusCode_1.BAD_REQUEST, "Failed to get all of the delivery area.");
            return response_utils_1.default.ok(res, get_area);
        });
        this.createDeliveryAreaController = (0, catchError_utils_1.default)(async (req, res) => {
            const request_body = user_schema_1.DeliveryAreaSchema.parse(req.body);
            const create_area = await this.userService.createDeliveryArea(request_body);
            return response_utils_1.default.created(res, create_area);
        });
        this.updateAddressController = (0, catchError_utils_1.default)(async (req, res) => {
            const { addressId } = req.params;
            const data = req.body;
            (0, appAssert_utils_1.default)(addressId, httpStatusCode_1.NOT_FOUND, "Address ID is Missing.");
            const udpatedAddresss = await this.userService.updateAddress(addressId, data);
            return response_utils_1.default.ok(res, udpatedAddresss);
        });
        this.deleteAddressController = (0, catchError_utils_1.default)(async (req, res) => {
            const { addressId } = req.query;
            (0, appAssert_utils_1.default)(addressId, httpStatusCode_1.NOT_FOUND, "Address ID is Missing.");
            const deletedAddress = await this.userService.deleteAddress(addressId);
            return response_utils_1.default.ok(res, deletedAddress);
        });
        this.getAllCustomersController = (0, catchError_utils_1.default)(async (req, res) => {
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 10;
            const result = await this.userService.getAllCustomers({ page, limit });
            return response_utils_1.default.ok(res, result);
        });
    }
}
exports.default = UserController;
