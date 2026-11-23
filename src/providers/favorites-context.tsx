"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/providers/AuthContext";
import { apiFetch } from "@/lib/api";
import { errorToast, successToast } from "@/components/ui/toast";

const LOCAL_STORAGE_KEY = "velora_favorite_rooms";

interface FavoritesContextValue {
  favoriteIds: string[];
  isFavorite: (roomId: string) => boolean;
  toggleFavorite: (roomId: string, roomName?: string) => Promise<boolean>;
  addFavorite: (roomId: string, roomName?: string) => Promise<void>;
  removeFavorite: (roomId: string, roomName?: string) => Promise<void>;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

function readLocalFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((id) => String(id).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function writeLocalFavorites(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(unique));
  } catch (err) {
    console.warn("Failed to persist favorites to localStorage:", err);
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const syncedUserIdRef = useRef<string | null>(null);

  // Initialize and sync
  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    async function syncOrLoadFavorites() {
      if (isAuthenticated && user?.id) {
        // Only run sync once per authenticated user session transition
        const localFavorites = readLocalFavorites();

        try {
          if (localFavorites.length > 0) {
            // User had saved favorites in localstorage before logging in: sync them to DB preference!
            const res = await apiFetch("/api/profile/favorites/sync", {
              method: "PUT",
              body: JSON.stringify({ favoriteRoomIds: localFavorites }),
            });

            if (res.ok) {
              const data = await res.json();
              if (isMounted) {
                const merged = Array.isArray(data?.favoriteRoomIds) ? data.favoriteRoomIds : [];
                setFavoriteIds(merged);
                // Clear localstorage once synced to DB
                localStorage.removeItem(LOCAL_STORAGE_KEY);
              }
              return;
            }
          }

          // Otherwise fetch user favorites from database
          const res = await apiFetch("/api/profile/favorites", { method: "GET" });
          if (res.ok) {
            const data = await res.json();
            if (isMounted) {
              setFavoriteIds(Array.isArray(data?.favoriteRoomIds) ? data.favoriteRoomIds : []);
            }
          }
        } catch (err) {
          console.warn("Failed to fetch user favorite rooms from backend:", err);
          // Fallback to local storage if network error
          if (isMounted) {
            setFavoriteIds(readLocalFavorites());
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
            syncedUserIdRef.current = user.id;
          }
        }
      } else {
        // Guest user: read from localStorage
        syncedUserIdRef.current = null;
        if (isMounted) {
          setFavoriteIds(readLocalFavorites());
          setIsLoading(false);
        }
      }
    }

    syncOrLoadFavorites();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id, authLoading]);

  const isFavorite = useCallback(
    (roomId: string) => {
      if (!roomId) return false;
      const target = roomId.trim().toLowerCase();
      return favoriteIds.some((id) => id.trim().toLowerCase() === target);
    },
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (roomId: string, roomName?: string): Promise<boolean> => {
      if (!roomId) return false;
      const cleanId = roomId.trim();
      const wasFavorite = isFavorite(cleanId);
      const nextFavorite = !wasFavorite;

      // Optimistic update
      const updated = nextFavorite
        ? [...favoriteIds.filter((id) => id.trim().toLowerCase() !== cleanId.toLowerCase()), cleanId]
        : favoriteIds.filter((id) => id.trim().toLowerCase() !== cleanId.toLowerCase());

      setFavoriteIds(updated);

      if (isAuthenticated) {
        // Save by preference in database
        try {
          const res = await apiFetch(`/api/profile/favorites/toggle/${encodeURIComponent(cleanId)}`, {
            method: "POST",
          });

          if (!res.ok) {
            throw new Error(`Server returned status ${res.status}`);
          }

          const data = await res.json();
          if (Array.isArray(data?.favoriteRoomIds)) {
            setFavoriteIds(data.favoriteRoomIds);
          }

          if (nextFavorite) {
            successToast(
              "Added to Favorites",
              roomName ? `"${roomName}" saved to your preferences.` : "Room saved to your preferences."
            );
          } else {
            successToast(
              "Removed from Favorites",
              roomName ? `"${roomName}" removed from your preferences.` : "Room removed from your preferences."
            );
          }

          return nextFavorite;
        } catch (err) {
          // Revert optimistic update
          setFavoriteIds(favoriteIds);
          errorToast("Favorite Error", "Could not update your saved favorites in database.");
          console.error("Toggle favorite failed:", err);
          return wasFavorite;
        }
      } else {
        // Save in browser localStorage
        writeLocalFavorites(updated);

        if (nextFavorite) {
          successToast(
            "Saved to Favorites",
            roomName ? `"${roomName}" saved in browser storage.` : "Room saved in browser storage."
          );
        } else {
          successToast(
            "Removed from Favorites",
            roomName ? `"${roomName}" removed from browser storage.` : "Room removed from browser storage."
          );
        }

        return nextFavorite;
      }
    },
    [favoriteIds, isAuthenticated, isFavorite]
  );

  const addFavorite = useCallback(
    async (roomId: string, roomName?: string) => {
      if (!isFavorite(roomId)) {
        await toggleFavorite(roomId, roomName);
      }
    },
    [isFavorite, toggleFavorite]
  );

  const removeFavorite = useCallback(
    async (roomId: string, roomName?: string) => {
      if (isFavorite(roomId)) {
        await toggleFavorite(roomId, roomName);
      }
    },
    [isFavorite, toggleFavorite]
  );

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        isFavorite,
        toggleFavorite,
        addFavorite,
        removeFavorite,
        isLoading,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return context;
}
