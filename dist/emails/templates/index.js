"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WelcomeSubscriptionTemplate = exports.CancellationRejectedTemplate = exports.CancellationApprovedTemplate = exports.SubscriptionEndingTemplate = exports.PasswordResetTemplate = exports.VerifyEmailTemplate = void 0;
var verify_email_template_1 = require("./verify.email.template");
Object.defineProperty(exports, "VerifyEmailTemplate", { enumerable: true, get: function () { return __importDefault(verify_email_template_1).default; } });
var password_reset_template_1 = require("./password-reset.template");
Object.defineProperty(exports, "PasswordResetTemplate", { enumerable: true, get: function () { return __importDefault(password_reset_template_1).default; } });
var subscription_ending_template_1 = require("./subscription-ending.template");
Object.defineProperty(exports, "SubscriptionEndingTemplate", { enumerable: true, get: function () { return __importDefault(subscription_ending_template_1).default; } });
var cancellation_approved_template_1 = require("./cancellation-approved.template");
Object.defineProperty(exports, "CancellationApprovedTemplate", { enumerable: true, get: function () { return __importDefault(cancellation_approved_template_1).default; } });
var cancellation_rejected_template_1 = require("./cancellation-rejected.template");
Object.defineProperty(exports, "CancellationRejectedTemplate", { enumerable: true, get: function () { return __importDefault(cancellation_rejected_template_1).default; } });
var welcome_subscription_template_1 = require("./welcome-subscription.template");
Object.defineProperty(exports, "WelcomeSubscriptionTemplate", { enumerable: true, get: function () { return __importDefault(welcome_subscription_template_1).default; } });
