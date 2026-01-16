import NotificationSSEService from "@/modules/notifications/services/notification.sse.services";

// Single SSE service instance
export const sseService = new NotificationSSEService();

// Heartbeat interval reference
export let heartbeatInterval: NodeJS.Timeout | null = null;

// Initialize SSE after MongoDB is connected
export function initializeSSE() {
  sseService.initializeChangeStream();

  // Setup heartbeat to keep connections alive (every 30 seconds)
  heartbeatInterval = setInterval(() => {
    sseService.sendHeartbeat();
  }, 30000);
}

// Cleanup SSE connections
export function cleanupSSE() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  sseService.cleanup();
}
