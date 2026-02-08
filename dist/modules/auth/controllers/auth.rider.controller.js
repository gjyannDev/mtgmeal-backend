"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const user_types_1 = require("../../user/types/user.types");
const signin_factory_1 = require("./signin.factory");
class RiderAuthController {
    constructor(authService) {
        this.authService = authService;
        this.riderSignInController = (0, signin_factory_1.createSignInController)(this.authService, [user_types_1.UserRole.Rider], "full");
    }
}
exports.default = RiderAuthController;
