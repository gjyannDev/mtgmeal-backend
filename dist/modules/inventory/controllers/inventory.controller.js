"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const inventory_schema_1 = require("../../../modules/inventory/inventory.schema");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const luxon_1 = require("luxon");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
class InventoryController {
    constructor(inventoryService) {
        this.inventoryService = inventoryService;
        this.createItemController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const { item, created } = await this.inventoryService.createItem(data);
            logs_utils_1.logger.info("Processed item creation item=%s created=%d", item?.id, created);
            return response_utils_1.default.created(res, item);
        });
        this.updateItemController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const data = req.body;
            const options = {
                new: true,
                runValidators: true,
            };
            const { updatedItem, updated } = await this.inventoryService.updateItem({
                id,
                update: data,
                options,
            });
            logs_utils_1.logger.info("Update item successfull item=%s updated=%d", updatedItem?.id, updated);
            return response_utils_1.default.ok(res, updatedItem);
        });
        //TODO: Make sure that you should not delete an item that is included in a meal.
        this.deleteItemController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const options = {
                new: true,
                runValidators: true,
            };
            const { deletedItem, deleted } = await this.inventoryService.deleteItem({
                id,
                update: {
                    isDeleted: true,
                    deletedAt: luxon_1.DateTime.now().setZone("Asia/Manila"),
                },
                options,
            });
            logs_utils_1.logger.info("Delete item successfull item=%s deleted=%d", deletedItem?.id, deleted);
            return response_utils_1.default.ok(res, deletedItem);
        });
        this.getAllItemController = (0, catchError_utils_1.default)(async (req, res) => {
            const pageIndex = Number(req.query.pageIndex ?? 0);
            const pageSize = Number(req.query.pageSize ?? 10);
            const { itemName, itemCategory, stockStatus } = req.query;
            const filter = { isDeleted: false };
            if (itemName)
                filter.itemName = { $regex: itemName, $options: "i" };
            if (itemCategory)
                filter.itemCategory = itemCategory;
            if (stockStatus)
                filter.stockStatus = stockStatus;
            const options = {
                select: "_id itemName unit itemUnit createdAt sku itemCategory unitCost reorderLevel currentStock stockStatus expirationDate",
                lean: true,
            };
            const itemsData = await this.inventoryService.getTableItemData({
                filter,
                pageIndex,
                pageSize,
                sort: { createdAt: -1 },
                options,
            });
            return response_utils_1.default.ok(res, itemsData);
        });
        this.createMealController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const { meal, created } = await this.inventoryService.createMeal(data);
            logs_utils_1.logger.info("Processed meal creation meal=%s created=%d", meal?.id, created);
            return response_utils_1.default.created(res, meal);
        });
        this.updateMealController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const data = req.body;
            const options = {
                new: true,
                runValidators: true,
            };
            const { updatedMeal, updated } = await this.inventoryService.updateMeal({
                id,
                update: data,
                options,
            });
            logs_utils_1.logger.info("Update item successfull meal=%s updated=%d", updatedMeal?.id, updated);
            return response_utils_1.default.ok(res, updatedMeal);
        });
        this.deleteMealAndCascadeMacrosController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const options = {
                new: true,
                runValidators: true,
            };
            const { deletedMeal, deleted } = await this.inventoryService.deleteMealAndCascadeMacros({
                id,
                update: {
                    isDeleted: true,
                    deletedAt: luxon_1.DateTime.now().setZone("Asia/Manila"),
                },
                options,
            });
            logs_utils_1.logger.info("Delete item successfull meal=%s deleted=%d", deletedMeal?.id, deleted);
            return response_utils_1.default.ok(res, deletedMeal);
        });
        this.getAllMealController = (0, catchError_utils_1.default)(async (req, res) => {
            const pageIndex = Number(req.query.pageIndex ?? 0);
            const pageSize = Number(req.query.pageSize ?? 10);
            const options = {
                select: "_id mealName ingredientEntry allergenTags createdAt updatedAt mealCategoryId unit",
                populate: {
                    path: "mealCategoryId",
                    select: "name",
                },
                lean: true,
            };
            const mealData = await this.inventoryService.getTableMealData({
                filter: {},
                pageIndex,
                pageSize,
                sort: { createdAt: -1 },
                options,
            });
            return response_utils_1.default.ok(res, mealData);
        });
        this.createMealCategoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const { mealCategory, created } = await this.inventoryService.createMealCategory(data);
            logs_utils_1.logger.info("Processed meal category creation mealCategory=%s created=%d", mealCategory?.id, created);
            return response_utils_1.default.created(res, mealCategory);
        });
        this.updateMealCategoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const data = req.body;
            const options = {
                new: true,
                runValidators: true,
            };
            const { updateMealCategory, updated } = await this.inventoryService.updateMealCategory({
                id,
                update: data,
                options,
            });
            logs_utils_1.logger.info("Update Meal Category successfull mealCategory=%s updated=%d", updateMealCategory?.id, updated);
            return response_utils_1.default.ok(res, updateMealCategory);
        });
        this.deleteMealCategoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const { deletedMealCategory, deleted } = await this.inventoryService.deleteMealCategory({
                id,
                session: undefined,
            });
            logs_utils_1.logger.info("Delete Meal Category successfull mealCategory=%s deleted=%d", deletedMealCategory?.id, deleted);
            return response_utils_1.default.ok(res, deletedMealCategory);
        });
        this.getTabeDataMealCategoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const pageIndex = Number(req.query.pageIndex ?? 0);
            const pageSize = Number(req.query.pageSize ?? 10);
            const options = {
                select: "_id name description createdAt updatedAt",
                lean: true,
            };
            const mealCategory = await this.inventoryService.getTableMealCategoryData({
                filter: {},
                pageIndex,
                pageSize,
                sort: { createdAt: 1 },
                options,
            });
            return response_utils_1.default.ok(res, mealCategory);
        });
        this.getAllMealCategoryOptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const options = {
                select: "description name createdAt _id",
            };
            const getAllCategory = await this.inventoryService.getAllMealCategoryOptions({
                filter: {},
                options,
            });
            (0, appAssert_utils_1.default)(getAllCategory, httpStatusCode_1.NOT_FOUND, "Failed to get all of meals.");
            return response_utils_1.default.ok(res, getAllCategory);
        });
        this.assignMacrosMealPlanMeal = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const filter = {
                mealPlanId: data.mealPlanId,
                mealId: data.mealId,
            };
            const update = {
                $set: data,
            };
            const { assigned_macros, created } = await this.inventoryService.assignMacrosMealPlanMeal({
                filter,
                update,
            });
            logs_utils_1.logger.info("Assigned macros on meal per plan macros=%s created=%d", assigned_macros?.id, created);
            return response_utils_1.default.ok(res, assigned_macros);
        });
        this.getItemOptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const options = {
                select: "_id itemName unit createdAt",
            };
            const getItemOptions = await this.inventoryService.getItemOptions({
                filter: {},
                options,
            });
            (0, appAssert_utils_1.default)(getItemOptions, httpStatusCode_1.NOT_FOUND, "Failed to get all of item for options.");
            return response_utils_1.default.ok(res, getItemOptions);
        });
        this.getItemByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.NOT_FOUND, "ID is required.");
            //TODO: add select and add db types for it
            const options = {
                lean: true,
            };
            const item = await this.inventoryService.getItemById({ id, options });
            (0, appAssert_utils_1.default)(item, httpStatusCode_1.NOT_FOUND, "Failed to get item by id.");
            return response_utils_1.default.ok(res, item);
        });
        this.getMealPlanMacrosByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.NOT_FOUND, "ID is required.");
            const options = {
                lean: true,
            };
            const filter = {
                mealId: id,
            };
            const macros = await this.inventoryService.getMealPlanMacrosById({
                filter,
                options,
            });
            (0, appAssert_utils_1.default)(macros, httpStatusCode_1.NOT_FOUND, "Failed to get macros by id.");
            return response_utils_1.default.ok(res, macros);
        });
        this.updateMacrosController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const data = req.body;
            const options = {
                new: true,
                runValidators: true,
            };
            const { updateMacros, updated } = await this.inventoryService.updateMacros({
                id,
                update: data,
                options,
            });
            logs_utils_1.logger.info("Update Macros successfull macros=%s updated=%d", updateMacros?.id, updated);
            return response_utils_1.default.ok(res, updateMacros);
        });
        this.getMacrosPerMealIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { mealId } = inventory_schema_1.MacrosByMealIdQuerySchema.parse(req.query);
            const options = {
                select: "_id mealPlanId mealId nutritional createdAt updatedAt",
                lean: true,
            };
            const macros = await this.inventoryService.getAllMacrosPerMealId({
                filter: { mealId },
                options,
            });
            return response_utils_1.default.ok(res, macros);
        });
        this.getMealOptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const { slot } = req.query;
            const getMealOptions = await this.inventoryService.getMealOptions(slot);
            (0, appAssert_utils_1.default)(getMealOptions, httpStatusCode_1.NOT_FOUND, "Failed to get all of meals for options.");
            return response_utils_1.default.ok(res, getMealOptions);
        });
        this.adjustStockController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const { updatedItem, adjustmentLog } = await this.inventoryService.adjustStock(data);
            logs_utils_1.logger.info("Stock adjustment processed item=%s type=%s quantity=%d", updatedItem?.id, adjustmentLog?.type, adjustmentLog?.quantity);
            return response_utils_1.default.ok(res, { updatedItem, adjustmentLog });
        });
    }
}
exports.default = InventoryController;
