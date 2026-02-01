import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import AppSettings from "../models/app-settings.model";
import { IAppSettingsDocument } from "../types/app-settings.types";

export default class AppSettingsRepository extends BaseRepository<IAppSettingsDocument> {
  constructor(model: Model<IAppSettingsDocument> = AppSettings) {
    super(model);
  }

  // Get the singleton app settings document
  getSettings = async () => {
    return this.model.findOne({}).lean().exec();
  };

  // Create initial settings if not exists
  createSettings = async (
    data: Partial<IAppSettingsDocument>,
    session?: ClientSession,
  ) => {
    const existing = await this.model.findOne({});
    if (existing) {
      return existing;
    }
    return this.create(data, session);
  };

  // Update settings with generic data
  updateSettings = async (
    data: Record<string, unknown>,
    session?: ClientSession,
  ) => {
    const options = session
      ? { new: true, session, upsert: true }
      : { new: true, upsert: true };
    return this.model
      .findOneAndUpdate({}, { $set: data }, options)
      .lean()
      .exec();
  };

  // Update subscription settings only
  updateSubscriptionSettings = async (
    data: Record<string, unknown>,
    session?: ClientSession,
  ) => {
    const updateData: Record<string, unknown> = {};
    Object.entries(data).forEach(([key, value]) => {
      updateData[`subscriptionSettings.${key}`] = value;
    });
    const options = session
      ? { new: true, session, upsert: true }
      : { new: true, upsert: true };
    return this.model
      .findOneAndUpdate({}, { $set: updateData }, options)
      .lean()
      .exec();
  };

  // Update business hours only
  updateBusinessHours = async (
    data: Record<string, unknown>,
    session?: ClientSession,
  ) => {
    const updateData: Record<string, unknown> = {};
    Object.entries(data).forEach(([key, value]) => {
      updateData[`businessHours.${key}`] = value;
    });
    const options = session
      ? { new: true, session, upsert: true }
      : { new: true, upsert: true };
    return this.model
      .findOneAndUpdate({}, { $set: updateData }, options)
      .lean()
      .exec();
  };

  // Update business info only
  updateBusinessInfo = async (
    data: Record<string, unknown>,
    session?: ClientSession,
  ) => {
    const updateData: Record<string, unknown> = {};
    Object.entries(data).forEach(([key, value]) => {
      updateData[`businessInfo.${key}`] = value;
    });
    const options = session
      ? { new: true, session, upsert: true }
      : { new: true, upsert: true };
    return this.model
      .findOneAndUpdate({}, { $set: updateData }, options)
      .lean()
      .exec();
  };

  // Get or create settings (ensures settings always exist)
  getOrCreateSettings = async () => {
    const settings = await this.getSettings();
    if (settings) {
      return settings;
    }
    const created = await this.createSettings({});
    if (created) {
      return this.getSettings();
    }
    return null;
  };
}
