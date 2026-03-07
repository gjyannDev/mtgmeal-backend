"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadThumbnailsController = void 0;
const cloudinary_utils_1 = require("../../../utils/cloudinary.utils");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appError_utils_1 = __importDefault(require("../../../utils/appError.utils"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
exports.uploadThumbnailsController = (0, catchError_utils_1.default)(async (req, res) => {
    const files = req.files;
    (0, appAssert_utils_1.default)(files?.length > 0, httpStatusCode_1.BAD_REQUEST, "No files provided");
    try {
        const formatted = await (0, cloudinary_utils_1.uploadFilesToCloudinary)(files, {
            folder: "mtgmeal/thumbnails",
        });
        return res.json(formatted);
    }
    catch (error) {
        if (error?.name === "TimeoutError" || error?.http_code === 499) {
            throw new appError_utils_1.default(httpStatusCode_1.GATEWAY_TIMEOUT, "Upload timed out. Please check your connection and try again.");
        }
        throw error;
    }
});
