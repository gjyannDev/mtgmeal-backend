import { Router } from "express";
import { getAllDeliveryAreaController } from "../controllers/delivery-area.controller";

const deliveryAreaRouter = Router()

deliveryAreaRouter.get("/get-all-area", getAllDeliveryAreaController)

export default deliveryAreaRouter;
