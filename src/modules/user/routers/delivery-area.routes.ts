import { Router } from "express";
import {
  createDeliveryAreaController,
  getAllDeliveryAreaController,
} from "../controllers/delivery-area.controller";

const deliveryAreaRouter = Router();

deliveryAreaRouter.get("/get-all-area", getAllDeliveryAreaController);
deliveryAreaRouter.post("/post-area", createDeliveryAreaController);

export default deliveryAreaRouter;
