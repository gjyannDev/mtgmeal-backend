import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import InventoryController from "../controllers/inventory.controller";
import {
  CreateItemSchema,
  CreateMealSchema,
  PaginatedItemQuerySchema,
  ParamsIdSchema,
  UpdateItemSchema,
  UpdateMealSchema,
} from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import MealRepository from "../repository/meal.repository";
import InventoryService from "../services/inventory.services";

const inventoryRouter = Router();

const itemRepository = new ItemRepository();
const mealRepository = new MealRepository();

const inventoryService = new InventoryService(itemRepository, mealRepository);
const inventoryController = new InventoryController(inventoryService);

//TODO: need to make sure that you cannot delete items that is used by meal library

//Get
inventoryRouter.get(
  "/inventory-items/get",
  validateRequest({
    query: PaginatedItemQuerySchema,
  }),
  inventoryController.getAllItemController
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
  inventoryController.deleteMealController
);

export default inventoryRouter;
