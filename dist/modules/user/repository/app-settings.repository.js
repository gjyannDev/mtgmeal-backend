"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const app_settings_model_1 = __importDefault(require("../models/app-settings.model"));
class AppSettingsRepository extends BaseRepository_1.default {
    constructor(model = app_settings_model_1.default) {
        super(model);
        // Get the singleton app settings document
        this.getSettings = async () => {
            return this.model.findOne({}).lean().exec();
        };
        // Create initial settings if not exists
        this.createSettings = async (data, session) => {
            const existing = await this.model.findOne({});
            if (existing) {
                return existing;
            }
            return this.create(data, session);
        };
        // Update settings with generic data
        this.updateSettings = async (data, session) => {
            const options = session
                ? { new: true, session, upsert: true }
                : { new: true, upsert: true };
            return this.model
                .findOneAndUpdate({}, { $set: data }, options)
                .lean()
                .exec();
        };
        // Update subscription settings only
        this.updateSubscriptionSettings = async (data, session) => {
            const updateData = {};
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
        this.updateBusinessHours = async (data, session) => {
            const updateData = {};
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
        this.updateBusinessInfo = async (data, session) => {
            const updateData = {};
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
        this.getOrCreateSettings = async () => {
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
}
exports.default = AppSettingsRepository;
