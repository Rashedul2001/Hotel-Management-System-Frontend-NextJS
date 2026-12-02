"use client";

import { useEffect, useState } from "react";
import { getHotelInfo } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";

export function PrivacyOfficerContact() {
  const [privacyEmail, setPrivacyEmail] = useState(
    DEFAULT_HOTEL_INFO.privacyEmail || "privacy@velorahotels.com"
  );
  const [frontDeskPhone, setFrontDeskPhone] = useState(
    DEFAULT_HOTEL_INFO.frontDeskPhone || DEFAULT_HOTEL_INFO.phone
  );

  useEffect(() => {
    let active = true;
    const load = () => {
      getHotelInfo()
        .then((info) => {
          if (!active) return;
          setPrivacyEmail(info.privacyEmail || info.email || "privacy@velorahotels.com");
          setFrontDeskPhone(info.frontDeskPhone || info.phone || "");
        })
        .catch(() => {});
    };

    load();
    const handleUpdate = () => load();
    window.addEventListener("velora:hotel-info-updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("velora:hotel-info-updated", handleUpdate);
    };
  }, []);

  return (
    <>
      Contact our privacy officer at{" "}
      <a
        href={`mailto:${privacyEmail}`}
        className="text-primary font-medium underline underline-offset-4 hover:text-primary/80"
      >
        {privacyEmail}
      </a>
      {frontDeskPhone ? (
        <>
          {" "}
          or reach our Front Desk at{" "}
          <a
            href={`tel:${frontDeskPhone}`}
            className="text-foreground font-medium hover:underline"
          >
            {frontDeskPhone}
          </a>
          .
        </>
      ) : (
        " or visit our Front Desk."
      )}
    </>
  );
}
