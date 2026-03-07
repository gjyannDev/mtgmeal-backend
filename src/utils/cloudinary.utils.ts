import cloudinary from "@/config/api/cloudinary.client";
import type { UploadApiResponse } from "cloudinary";

interface CloudinaryUploadOptions {
  folder?: string;
  resourceType?: "image" | "video" | "raw" | "auto";
  timeout?: number;
}

export function uploadBufferToCloudinary(
  buffer: Buffer,
  options: CloudinaryUploadOptions = {},
): Promise<UploadApiResponse> {
  const {
    folder = "mtgmeal",
    resourceType = "image",
    timeout = 60000,
  } = options;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        timeout,
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(error ?? new Error("Cloudinary upload failed"));
        }
        resolve(result);
      },
    );

    stream.end(buffer);
  });
}

export async function uploadFilesToCloudinary(
  files: Express.Multer.File[],
  options: CloudinaryUploadOptions = {},
) {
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
