import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import AdminProfile from "../models/admin-profile.model";
import { IAdminProfileDocument } from "../types/admin-profile.types";

export default class AdminProfileRepository extends BaseRepository<IAdminProfileDocument> {
  constructor(model: Model<IAdminProfileDocument> = AdminProfile) {
    super(model);
  }
}
