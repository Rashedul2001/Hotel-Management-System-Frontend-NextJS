"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import * as signalR from "@microsoft/signalr";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthContext";
import { syncWebPushIfPermitted } from "@/lib/push-notifications";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5052";

export interface RealtimeNotificationPayload {
  id?: string;
  intId?: number;
  title: string;
  message: string;
  type?: string;
  link?: string | null;
  pushEnabled?: boolean;
  createdAt?: string;
}

export function RealtimeNotifications() {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    // Keep Service Worker Web Push subscription synced if permission was already granted
    void syncWebPushIfPermitted();

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/dashboard`, {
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

    connection.on("ReceiveNotification", (payload: RealtimeNotificationPayload) => {
      if (!payload?.title) return;

      window.dispatchEvent(
        new CustomEvent("velora:notification", { detail: payload })
      );

      toast.info(payload.title, {
        description: payload.message,
        action: payload.link
          ? {
              label: "View",
              onClick: () => router.push(payload.link!),
            }
          : undefined,
      });
    });

    connection.start().catch(() => {
      // Fallback polling in Navbar / PMSTopbar covers offline hub restarts
    });

    return () => {
      void connection.stop();
    };
  }, [isAuthenticated, user?.id, router]);

  return null;
}
