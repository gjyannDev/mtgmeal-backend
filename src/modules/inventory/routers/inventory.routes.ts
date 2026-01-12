import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import InventoryController from "../controllers/inventory.controller";
import {
  AggregatedIngredientSchema,
  CreateItemSchema,
  CreateMealCategorySchema,
  CreateMealPlanMealSchema,
  CreateMealSchema,
  DeductKitchenStockSchema,
  MacrosByMealIdQuerySchema,
  PaginatedItemQuerySchema,
  PaginatedMealCategoryQuerySchema,
  PaginatedMealQuerySchema,
  UpdateItemSchema,
  UpdateMealCategorySchema,
  UpdateMealPlanMealSchema,
  UpdateMealSchema,
} from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import MealRepository from "../repository/meal.repository";
import InventoryService from "../services/inventory.services";
import { ParamsIdSchema } from "@/shared/schema/common.schema";
import OrderRepository from "@/modules/orders/repository/order.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import { KitchenStockController } from "@/modules/inventory/controllers/kitchen.stock.controller";
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";

const inventoryRouter = Router();

const itemRepository = new ItemRepository();
const mealRepository = new MealRepository();
const mealCategoryRepository = new MealCategoryRepository();
const mealPlanMealRepository = new MealPlanMealRespository();
const orderRepository = new OrderRepository();
const kitchenStockRepository = new KitchenStockRepository();
const inventoryDeductionRepository = new InventoryDeductionRepository();

const inventoryService = new InventoryService(
  itemRepository,
  mealRepository,
  mealCategoryRepository,
  mealPlanMealRepository
);

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository,
  inventoryDeductionRepository
);

const inventoryController = new InventoryController(inventoryService);
const kitchenStockController = new KitchenStockController(kitchenStockService);

//Get
//TODO: in paginated with query make sure it's strict on the query
inventoryRouter.get(
  "/inventory-items/get",
  validateRequest({
    query: PaginatedItemQuerySchema,
  }),
  inventoryController.getAllItemController
);
inventoryRouter.get(
  "/inventory-meals/get",
  validateRequest({
    query: PaginatedMealQuerySchema,
  }),
  inventoryController.getAllMealController
);
inventoryRouter.get(
  "/inventory-meal-category/table",
  validateRequest({
    query: PaginatedMealCategoryQuerySchema,
  }),
  inventoryController.getTabeDataMealCategoryController
);
inventoryRouter.get(
  "/inventory-meal-category/get-all",
  inventoryController.getAllMealCategoryOptionsController
);
inventoryRouter.get(
  "/inventory-items/get-options",
  inventoryController.getItemOptionsController
);
inventoryRouter.get(
  "/inventory-items/item/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getItemByIdController
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macro/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getMealPlanMacrosByIdController
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macros",
  validateRequest({
    query: MacrosByMealIdQuerySchema,
  }),
  inventoryController.getMacrosPerMealIdController
);
inventoryRouter.get(
  "/inventory-meals/get-options",
  inventoryController.getMealOptionsController
);
inventoryRouter.get(
  "/kitchen-stock/aggregate",
  validateRequest({
    query: AggregatedIngredientSchema,
  }),
  kitchenStockController.aggregateKitchenIngredientController
);

//Post
inventoryRouter.post(
  "/inventory-items/create",
  validateRequest({
    body: CreateItemSchema,
  }),
  inventoryController.createItemController
);
inventoryRouter.post(
  "/inventory-meals/create",
  validateRequest({
    body: CreateMealSchema,
  }),
  inventoryController.createMealController
);
inventoryRouter.post(
  "/inventory-meal-category",
  validateRequest({
    body: CreateMealCategorySchema,
  }),
  inventoryController.createMealCategoryController
);
inventoryRouter.post(
  "/inventory-meal-plan-meals/assign-macros",
  validateRequest({
    body: CreateMealPlanMealSchema,
  }),
  inventoryController.assignMacrosMealPlanMeal
);
inventoryRouter.post(
  "/kitchen-stock/deduct",
  validateRequest({
    query: DeductKitchenStockSchema,
  }),
  kitchenStockController.duductEndOfDayKitchenStockController
);

//Update
inventoryRouter.patch(
  "/inventory-items/:id/update",
  validateRequest({
    body: UpdateItemSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateItemController
);
inventoryRouter.patch(
  "/inventory-meals/:id/update",
  validateRequest({
    body: UpdateMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealController
);
inventoryRouter.patch(
  "/inventory-meal-category/:id",
  validateRequest({
    body: UpdateMealCategorySchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealCategoryController
);
inventoryRouter.patch(
  "/inventory-meal-plan-meals/macro/:id",
  validateRequest({
    body: UpdateMealPlanMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMacrosController
);

//! need to make sure that you cannot delete items that is used by meal library
//Soft delete
inventoryRouter.patch(
  "/inventory-items/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteItemController
);
inventoryRouter.patch(
  "/inventory-meals/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealAndCascadeMacrosController
);

// Hard Delete
inventoryRouter.delete(
  "/inventory-meal-category/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealCategoryController
);

export default inventoryRouter;
