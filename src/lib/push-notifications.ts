"use client";

import { apiFetch } from "@/lib/api";

export type PushPermissionState = NotificationPermission | "unsupported";

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function getPushPermissionState(): PushPermissionState {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null;
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });
    await navigator.serviceWorker.ready;
    return registration;
  } catch (err) {
    console.warn("Service worker registration failed:", err);
    return null;
  }
}

export async function subscribeToWebPush(): Promise<{
  subscribed: boolean;
  permission: PushPermissionState;
  error?: string;
}> {
  if (!isPushSupported()) {
    return {
      subscribed: false,
      permission: "unsupported",
      error: "Push notifications are not supported by this browser.",
    };
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    return {
      subscribed: false,
      permission,
      error:
        permission === "denied"
          ? "Browser notification permission is blocked. Allow notifications in site settings."
          : "Notification permission was dismissed.",
    };
  }

  const registration = await registerPushServiceWorker();
  if (!registration) {
    return {
      subscribed: false,
      permission,
      error: "Could not register push service worker.",
    };
  }

  try {
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const keyRes = await apiFetch("/api/push/vapid-public-key", {
        method: "GET",
        cache: "no-store",
      });

      if (!keyRes.ok) {
        throw new Error("Unable to fetch server VAPID public key.");
      }

      const { publicKey } = (await keyRes.json()) as { publicKey: string };
      if (!publicKey) {
        throw new Error("Server returned an empty VAPID public key.");
      }

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error("Browser returned an incomplete push subscription.");
    }

    const saveRes = await apiFetch("/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys.p256dh,
          auth: json.keys.auth,
        },
      }),
    });

    if (!saveRes.ok) {
      const errData = await saveRes.json().catch(() => null);
      throw new Error(errData?.message || "Failed to save push subscription.");
    }

    return { subscribed: true, permission: "granted" };
  } catch (err) {
    return {
      subscribed: false,
      permission,
      error: err instanceof Error ? err.message : "Failed to enable browser push notifications.",
    };
  }
}

export async function unsubscribeFromWebPush(): Promise<void> {
  if (!isPushSupported()) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    if (!registration) return;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;

    await apiFetch("/api/push/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    }).catch(() => {});

    await subscription.unsubscribe();
  } catch (err) {
    console.warn("Failed to unsubscribe from Web Push:", err);
  }
}

export async function syncWebPushIfPermitted(): Promise<void> {
  if (!isPushSupported() || Notification.permission !== "granted") return;
  try {
    const profileRes = await apiFetch("/api/profile", { cache: "no-store" });
    if (profileRes.ok) {
      const profile = await profileRes.json();
      if (profile?.notificationPreferences?.pushNotificationsEnabled === false) {
        await unsubscribeFromWebPush();
        return;
      }
    }
    await subscribeToWebPush();
  } catch {
    // Ignore silent sync failures
  }
}

export async function sendTestPushNotification(): Promise<boolean> {
  const res = await apiFetch("/api/push/test", { method: "POST" });
  return res.ok;
}
