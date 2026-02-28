"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadThumbnailsController = void 0;
const cloudinary_utils_1 = require("../../../utils/cloudinary.utils");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
exports.uploadThumbnailsController = (0, catchError_utils_1.default)(async (req, res) => {
    const files = req.files;
    const formatted = await (0, cloudinary_utils_1.uploadFilesToCloudinary)(files, {
        folder: "mtgmeal/thumbnails",
    });
    return res.json(formatted);
});
