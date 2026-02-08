"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.heartbeatInterval = exports.sseService = void 0;
exports.initializeSSE = initializeSSE;
exports.cleanupSSE = cleanupSSE;
const notification_sse_services_1 = __importDefault(require("../../../modules/notifications/services/notification.sse.services"));
// Single SSE service instance
exports.sseService = new notification_sse_services_1.default();
// Heartbeat interval reference
exports.heartbeatInterval = null;
// Initialize SSE after MongoDB is connected
function initializeSSE() {
    exports.sseService.initializeChangeStream();
    // Setup heartbeat to keep connections alive (every 30 seconds)
    exports.heartbeatInterval = setInterval(() => {
        exports.sseService.sendHeartbeat();
    }, 30000);
}
// Cleanup SSE connections
function cleanupSSE() {
    if (exports.heartbeatInterval) {
        clearInterval(exports.heartbeatInterval);
        exports.heartbeatInterval = null;
    }
    exports.sseService.cleanup();
}
