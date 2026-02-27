"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_kitchen_controllers_1 = __importDefault(require("../controllers/auth.kitchen.controllers"));
const auth_services_1 = __importDefault(require("../services/auth.services"));
const authKitchenRouter = (0, express_1.Router)();
const authService = new auth_services_1.default();
const kitchenAuthController = new auth_kitchen_controllers_1.default(authService);
authKitchenRouter.post("/signin", kitchenAuthController.kitchenSignInController);
exports.default = authKitchenRouter;
