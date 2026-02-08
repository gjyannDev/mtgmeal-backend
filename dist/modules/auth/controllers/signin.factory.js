"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSignInController = createSignInController;
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const cookie_utils_1 = require("../../../utils/cookie.utils");
const logs_utils_1 = require("../../../utils/logs.utils");
const user_schema_1 = require("../../user/user.schema");
function createSignInController(authService, allowedRoles, responseMode = "minimal") {
    return (0, catchError_utils_1.default)(async (req, res) => {
        const request_data = user_schema_1.signInSchema.parse({
            ...req.body,
            userAgent: req.headers["user-agent"],
        });
        const { user, access_token, refresh_token } = await authService.signInAccount(request_data, {
            allowedRoles,
        });
        logs_utils_1.logger.info("Processed sign in. user=%s", user.userId);
        const response = responseMode === "full"
            ? {
                message: "Sign in Successfull",
                data: {
                    user,
                    accessToken: access_token,
                    refreshToken: refresh_token,
                },
            }
            : {
                message: "Sign in Successfull",
            };
        return (0, cookie_utils_1.setAuthCookies)({ res, access_token, refresh_token })
            .status(httpStatusCode_1.OK)
            .json(response);
    });
}
