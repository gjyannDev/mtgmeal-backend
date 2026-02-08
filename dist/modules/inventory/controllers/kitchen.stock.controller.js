"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KitchenStockController = void 0;
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
class KitchenStockController {
    constructor(kitchenStockService) {
        this.kitchenStockService = kitchenStockService;
        this.aggregateKitchenIngredientController = (0, catchError_utils_1.default)(async (req, res) => {
            const { kitchenDate } = req.query;
            const kitchenDateISO = kitchenDate;
            (0, appAssert_utils_1.default)(kitchenDateISO, httpStatusCode_1.NOT_FOUND, "Missing Kitchen Date.");
            const aggregatedIngredients = await this.kitchenStockService.aggregateKitchenIngredientsService({
                kitchenDateISO,
            });
            return response_utils_1.default.ok(res, aggregatedIngredients);
        });
        this.duductEndOfDayKitchenStockController = (0, catchError_utils_1.default)(async (req, res) => {
            const { kitchenDate } = req.query;
            const kitchenDateISO = kitchenDate;
            (0, appAssert_utils_1.default)(kitchenDateISO, httpStatusCode_1.NOT_FOUND, "Missing Kitchen Date.");
            const deductIngredients = await this.kitchenStockService.duductEndOfDayKitchenStock(kitchenDateISO);
            return response_utils_1.default.ok(res, deductIngredients);
        });
    }
}
exports.KitchenStockController = KitchenStockController;
