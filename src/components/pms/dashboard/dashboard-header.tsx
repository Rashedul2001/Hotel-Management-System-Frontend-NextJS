"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Clock,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  Moon,
  Radio,
  Shield,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { HotelWeather } from "@/types/dashboard";

interface DashboardHeaderProps {
  displayName: string;
  propertyName: string;
  propertyTagline?: string;
  totalPhysicalRooms: number;
  isSuperAdmin: boolean;
  isLive: boolean;
  periodSubtitle?: string;
  hotelAddress?: string;
  weather?: HotelWeather | null;
  dateFilter: "today" | "week" | "month";
  onDateFilterChange: (filter: "today" | "week" | "month") => void;
}

function renderWeatherIcon(
  kind: string,
  isDay = true,
  className = "size-5"
): React.ReactNode {
  switch (kind) {
    case "clear":
      return isDay ? (
        <Sun className={cn(className, "text-amber-500")} />
      ) : (
        <Moon className={cn(className, "text-sky-400")} />
      );
    case "partly-cloudy":
      return <CloudSun className={cn(className, "text-amber-400")} />;
    case "cloudy":
      return <Cloud className={cn(className, "text-slate-400")} />;
    case "fog":
      return <CloudFog className={cn(className, "text-slate-400")} />;
    case "drizzle":
      return <CloudDrizzle className={cn(className, "text-sky-400")} />;
    case "rain":
      return <CloudRain className={cn(className, "text-sky-500")} />;
    case "storm":
      return <CloudLightning className={cn(className, "text-violet-500")} />;
    case "snow":
      return <Snowflake className={cn(className, "text-cyan-400")} />;
    default:
      return <CloudSun className={cn(className, "text-amber-400")} />;
  }
}

export function DashboardHeader({
  displayName,
  propertyName,
  propertyTagline = "Luxury Hospitality & PMS Command Center",
  totalPhysicalRooms,
  isSuperAdmin,
  isLive,
  periodSubtitle,
  hotelAddress,
  weather,
  dateFilter,
  onDateFilterChange,
}: DashboardHeaderProps) {
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");
  const [greeting, setGreeting] = useState<string>("Good day");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const bstTime = new Date(
        now.getTime() + (now.getTimezoneOffset() + 360) * 60000
      );

      const hours = bstTime.getHours();
      if (hours < 12) {
        setGreeting("Good morning");
      } else if (hours < 17) {
        setGreeting("Good afternoon");
      } else {
        setGreeting("Good evening");
      }

      setCurrentTime(
        bstTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );

      setCurrentDate(
        bstTime.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-card via-card to-accent/15 p-5 md:p-6 shadow-xs">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-primary/8 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top Row: Badges + Period Selector */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Building2 className="size-3.5" />
              {propertyName} · {totalPhysicalRooms} Keys
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border",
                isSuperAdmin
                  ? "bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/25"
                  : "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/25"
              )}
            >
              {isSuperAdmin ? (
                <ShieldCheck className="size-3.5" />
              ) : (
                <Shield className="size-3.5" />
              )}
              {isSuperAdmin ? "SuperAdmin Governance" : "Admin Operations"}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border",
                isLive
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              )}
            >
              <Radio className={cn("size-3", isLive && "animate-pulse")} />
              {isLive ? "Live Sync" : "Offline Snapshot"}
            </span>
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center self-start rounded-xl border border-border/70 bg-background/85 p-1 shadow-xs sm:self-auto">
            {(
              [
                { key: "today", label: "Today" },
                { key: "week", label: "This Week" },
                { key: "month", label: "This Month" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onDateFilterChange(opt.key)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                  dateFilter === opt.key
                    ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Row: Greeting & Live Weather Outlook */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          {/* Greeting + Clock */}
          <div className="space-y-2 lg:col-span-6">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {greeting},{" "}
              <span className="bg-linear-to-r from-primary to-primary/75 bg-clip-text text-transparent">
                {displayName}
              </span>
            </h1>

            <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
              {propertyTagline}
              {periodSubtitle ? ` · Viewing ${periodSubtitle}` : ""}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Calendar className="size-3.5 text-primary" />
                {currentDate || periodSubtitle || "Today"}
              </span>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-foreground font-semibold">
                <Clock className="size-3.5 text-primary" />
                {currentTime || "--:--:--"} (BST)
              </span>
              {(weather?.locationName || hotelAddress) && (
                <>
                  <span className="text-border">•</span>
                  <Link
                    href="/pms/settings/hotel-info"
                    title={
                      hotelAddress
                        ? `Configured address: ${hotelAddress} (click to edit)`
                        : "Configure hotel location"
                    }
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                  >
                    <MapPin className="size-3.5 text-primary shrink-0" />
                    <span className="truncate max-w-[220px]">
                      {weather?.locationName || hotelAddress}
                    </span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Live Property Weather & Upcoming Change Card */}
          <div className="lg:col-span-6">
            {weather ? (
              <div className="rounded-2xl border border-border/70 bg-background/70 p-3.5 md:p-4 backdrop-blur-xs space-y-3">
                {/* Top: Current Temp + Condition + Location */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-accent/60 border border-border/60">
                      {renderWeatherIcon(
                        weather.weatherKind,
                        weather.isDay,
                        "size-6"
                      )}
                    </div>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold tracking-tight text-foreground">
                          {Math.round(weather.currentTempC)}°C
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          {weather.condition}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
                        <span>Feels {Math.round(weather.feelsLikeC)}°C</span>
                        <span className="inline-flex items-center gap-1">
                          <Droplets className="size-3 text-sky-500" />
                          {weather.humidityPercent}%
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wind className="size-3 text-slate-400" />
                          {weather.windSpeedKmh} km/h
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Next 3-Day Mini Strip */}
                  {weather.dailyForecast.length > 0 && (
                    <div className="flex items-center gap-2">
                      {weather.dailyForecast.map((day) => (
                        <div
                          key={day.dateIso}
                          className="rounded-xl border border-border/50 bg-card/80 px-2.5 py-1.5 text-center min-w-[64px]"
                          title={`${day.dayLabel}: ${day.condition} (${day.minTempC}°–${day.maxTempC}°C)`}
                        >
                          <span className="block text-[10px] font-semibold text-muted-foreground">
                            {day.dayLabel}
                          </span>
                          <div className="my-0.5 flex justify-center">
                            {renderWeatherIcon(day.weatherKind, true, "size-3.5")}
                          </div>
                          <span className="block text-[11px] font-bold text-foreground">
                            {Math.round(day.maxTempC)}°{" "}
                            <span className="font-normal text-muted-foreground">
                              {Math.round(day.minTempC)}°
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upcoming Weather Change + Hourly Progression */}
                <div className="flex flex-col gap-2 border-t border-border/50 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                    <Sparkles className="size-3.5 text-primary shrink-0" />
                    <span className="line-clamp-1">{weather.changeSummary}</span>
                  </div>

                  {weather.upcomingHours.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                      {weather.upcomingHours.map((hr) => (
                        <div
                          key={hr.timeLabel}
                          className="flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1 text-[10px] shrink-0"
                          title={`${hr.timeLabel}: ${hr.condition}, ${hr.tempC}°C (${hr.precipitationProbability}% precip)`}
                        >
                          <span className="text-muted-foreground font-medium">
                            {hr.timeLabel}
                          </span>
                          {renderWeatherIcon(hr.weatherKind, true, "size-3")}
                          <span className="font-bold text-foreground">
                            {Math.round(hr.tempC)}°
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border/70 bg-background/40 p-4 text-xs text-muted-foreground flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CloudSun className="size-4 text-primary shrink-0" />
                  <span>
                    Local weather forecast temporarily unavailable for{" "}
                    <strong className="text-foreground">
                      {hotelAddress || "configured location"}
                    </strong>
                    .
                  </span>
                </div>
                <Link
                  href="/pms/settings/hotel-info"
                  className="text-primary font-semibold hover:underline shrink-0"
                >
                  Location Settings
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
