"use client";

import { RoomServiceWorkspace } from "@/components/pms/room-service/room-service-workspace";

export default function PMSRoomServiceSubPage() {
  return <RoomServiceWorkspace mode="orders" syncRoutes={true} />;
}
