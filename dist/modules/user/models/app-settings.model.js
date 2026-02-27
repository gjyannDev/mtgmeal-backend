"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const timeSlotSchema = new mongoose_1.default.Schema({
    open: { type: String, required: true },
    close: { type: String, required: true },
}, { _id: false });
const dayHoursSchema = new mongoose_1.default.Schema({
    isOpen: { type: Boolean, default: false },
    slots: { type: [timeSlotSchema], default: [] },
}, { _id: false });
const businessHoursSchema = new mongoose_1.default.Schema({
    monday: { type: dayHoursSchema, required: true },
    tuesday: { type: dayHoursSchema, required: true },
    wednesday: { type: dayHoursSchema, required: true },
    thursday: { type: dayHoursSchema, required: true },
    friday: { type: dayHoursSchema, required: true },
    saturday: { type: dayHoursSchema, required: true },
    sunday: { type: dayHoursSchema, required: true },
}, { _id: false });
const businessInfoSchema = new mongoose_1.default.Schema({
    businessName: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, default: "" },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    email: { type: String, required: true },
    website: { type: String, default: "" },
    description: { type: String, default: "" },
}, { _id: false });
const subscriptionSettingsSchema = new mongoose_1.default.Schema({
    maxActiveSubscriptionsPerWeek: {
        type: Number,
        required: true,
        default: 500,
    },
    allowNewSubscriptions: { type: Boolean, default: true },
    subscriptionCutoffTime: { type: String, default: "03:00" },
}, { _id: false });
const appSettingsSchema = new mongoose_1.default.Schema({
    subscriptionSettings: {
        type: subscriptionSettingsSchema,
        required: true,
        default: {
            maxActiveSubscriptionsPerWeek: 500,
            allowNewSubscriptions: true,
            subscriptionCutoffTime: "03:00",
        },
    },
    businessHours: {
        type: businessHoursSchema,
        required: true,
        default: {
            monday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
            tuesday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
            wednesday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
            thursday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
            friday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
            saturday: { isOpen: false, slots: [] },
            sunday: { isOpen: false, slots: [] },
        },
    },
    businessInfo: {
        type: businessInfoSchema,
        required: true,
        default: {
            businessName: "MTG Meal",
            address: "",
            city: "",
            state: "",
            postalCode: "",
            country: "Philippines",
            phoneNumber: "",
            email: "",
            website: "",
            description: "",
        },
    },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
const AppSettings = mongoose_1.default.model("AppSettings", appSettingsSchema);
exports.default = AppSettings;
