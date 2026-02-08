"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadThumbnailsController = void 0;
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
exports.uploadThumbnailsController = (0, catchError_utils_1.default)(async (req, res) => {
    const files = req.files;
    const host = req.get("host") || "";
    const protocol = req.protocol;
    const formatted = files.map((file) => ({
        url: `${protocol}://${host}/uploads/${file.filename}`,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeInKb: Math.round(file.size / 1024),
    }));
    return res.json(formatted);
});
