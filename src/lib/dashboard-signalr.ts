import * as signalR from "@microsoft/signalr";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5052";

export type DashboardUpdatePayload = {
  type?: string;
  roomId?: string;
  roomNumber?: number;
  newStatus?: string;
  bookingId?: string;
  guestName?: string;
  timestamp?: string;
};

export function createDashboardHubConnection(
  onUpdate: (payload: DashboardUpdatePayload) => void,
  onConnectionChange?: (isConnected: boolean) => void
): signalR.HubConnection | null {
  if (typeof window === "undefined") {
    return null;
  }

  const hubUrl = `${API_URL}/hubs/dashboard`;

  const connection = new signalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      withCredentials: true,
      skipNegotiation: false,
      transport:
        signalR.HttpTransportType.WebSockets |
        signalR.HttpTransportType.ServerSentEvents |
        signalR.HttpTransportType.LongPolling,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.None)
    .build();

  connection.on("DashboardUpdated", (payload: DashboardUpdatePayload) => {
    onUpdate(payload);
  });

  connection.on("RoomStatusChanged", (payload: DashboardUpdatePayload) => {
    onUpdate(payload);
  });

  connection.onreconnecting(() => {
    onConnectionChange?.(false);
  });

  connection.onreconnected(() => {
    onConnectionChange?.(true);
  });

  connection.onclose(() => {
    onConnectionChange?.(false);
  });

  return connection;
}
