"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const auth_rider_controller_1 = __importDefault(require("../../../modules/auth/controllers/auth.rider.controller"));
const express_1 = require("express");
const auth_services_1 = __importDefault(require("../services/auth.services"));
const riderAdminRouter = (0, express_1.Router)();
const authService = new auth_services_1.default();
const riderAuthController = new auth_rider_controller_1.default(authService);
riderAdminRouter.post("/signin", riderAuthController.riderSignInController);
exports.default = riderAdminRouter;
