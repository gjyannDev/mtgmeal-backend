"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadBufferToCloudinary = uploadBufferToCloudinary;
exports.uploadFilesToCloudinary = uploadFilesToCloudinary;
const cloudinary_client_1 = __importDefault(require("../config/api/cloudinary.client"));
function uploadBufferToCloudinary(buffer, options = {}) {
    const { folder = "mtgmeal", resourceType = "image", timeout = 60000, } = options;
    return new Promise((resolve, reject) => {
        const stream = cloudinary_client_1.default.uploader.upload_stream({
            folder,
            resource_type: resourceType,
            timeout,
            transformation: [{ quality: "auto", fetch_format: "auto" }],
        }, (error, result) => {
            if (error || !result) {
                return reject(error ?? new Error("Cloudinary upload failed"));
            }
            resolve(result);
        });
        stream.end(buffer);
    });
}
async function uploadFilesToCloudinary(files, options = {}) {
    const uploads = files.map(async (file) => {
        const result = await uploadBufferToCloudinary(file.buffer, options);
        return {
            url: result.secure_url,
            publicId: result.public_id,
            originalName: file.originalname,
            mimeType: file.mimetype,
            sizeInKb: Math.round(file.size / 1024),
        };
    });
    return Promise.all(uploads);
}
