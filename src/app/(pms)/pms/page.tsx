"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthContext";
import { isManagerRole } from "@/lib/role-utils";

export default function PMSIndexPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isManagerRole(user?.roles ?? [])) {
      router.replace("/pms/dashboard");
    } else {
      router.replace("/pms/notifications");
    }
  }, [isLoading, user?.roles, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
      Loading your Velora workspace...
    </div>
  );
}
