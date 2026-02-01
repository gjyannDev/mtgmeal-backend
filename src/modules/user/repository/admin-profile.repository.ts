import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import AdminProfile from "../models/admin-profile.model";
import { IAdminProfileDocument } from "../types/admin-profile.types";

export default class AdminProfileRepository extends BaseRepository<IAdminProfileDocument> {
  constructor(model: Model<IAdminProfileDocument> = AdminProfile) {
    super(model);
  }

  /**
   * Get admin profile with user details
   */
  async getAdminProfileWithUser(userId: string) {
    return this.model
      .findOne({ userId })
      .populate("userId", "email role")
      .lean();
  }

  /**
   * Get all admin/kitchen profiles
   */
  async getAllAdminProfiles(filter: { isActive?: boolean } = {}) {
    return this.model.find(filter).populate("userId", "email role").lean();
  }
}
