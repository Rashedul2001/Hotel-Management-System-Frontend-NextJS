"use client";

import { useEffect } from "react";
import { initClientErrorLogging } from "@/lib/client-logger";

export function ClientErrorReporter() {
  useEffect(() => {
    initClientErrorLogging();
  }, []);

  return null;
}
