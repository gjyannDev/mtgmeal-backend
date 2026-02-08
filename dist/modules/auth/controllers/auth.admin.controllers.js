"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const user_types_1 = require("../../user/types/user.types");
const signin_factory_1 = require("./signin.factory");
class AdminAuthController {
    constructor(authService) {
        this.authService = authService;
        this.adminSignInController = (0, signin_factory_1.createSignInController)(this.authService, [user_types_1.UserRole.Admin], "minimal");
    }
}
exports.default = AdminAuthController;
