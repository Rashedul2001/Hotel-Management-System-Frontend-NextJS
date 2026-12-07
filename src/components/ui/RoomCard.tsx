import { useState } from "react";
import { useRouter } from "next/navigation";
import { Room } from "@/types/room";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useFavorites } from "@/providers/favorites-context";
import { errorToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDateToDDMMYYYY, formatLocalIsoDate, parseDateString } from "@/lib/date-utils";
import { AvailabilityModal } from "@/components/hotel/availability-modal";
import { FcTodoList } from "react-icons/fc";
import { FiArrowRight, FiGrid, FiHeart, FiUsers } from "react-icons/fi";

type RoomCardProps = {
    room: Room;
    view: "list" | "grid";
    checkInDate?: string;
    checkOutDate?: string;
    guests?: number;
    preferenceMatch?: boolean;
};

const RoomCard = ({ room, view, checkInDate, checkOutDate, guests, preferenceMatch }: RoomCardProps) => {
    const router = useRouter();
    const { isFavorite, toggleFavorite } = useFavorites();
    const isLoved = isFavorite(room.id);

    const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
    const [altRooms, setAltRooms] = useState<Room[]>([]);
    const [isChecking, setIsChecking] = useState(false);

    const parsedInDate = checkInDate ? parseDateString(checkInDate) : undefined;
    const parsedOutDate = checkOutDate ? parseDateString(checkOutDate) : undefined;
    const [modalInDate, setModalInDate] = useState<Date | undefined>(parsedInDate);
    const [modalOutDate, setModalOutDate] = useState<Date | undefined>(parsedOutDate);

    const isBookable =
        room.status !== "Maintenance" &&
        room.status !== "Blocked";

    const queryParams = new URLSearchParams();
    if (checkInDate) queryParams.set("checkIn", checkInDate);
    if (checkOutDate) queryParams.set("checkOut", checkOutDate);
    if (guests) queryParams.set("guests", String(guests));
    const queryStr = queryParams.toString() ? `?${queryParams.toString()}` : "";

    const buildCheckoutUrl = (inD?: Date, outD?: Date) => {
        const inParam = inD ? formatDateToDDMMYYYY(inD) : checkInDate;
        const outParam = outD ? formatDateToDDMMYYYY(outD) : checkOutDate;
        return `/checkout?room=${room.id}${inParam ? `&checkIn=${encodeURIComponent(inParam)}` : ""}${outParam ? `&checkOut=${encodeURIComponent(outParam)}` : ""}${guests ? `&guests=${encodeURIComponent(String(guests))}` : ""}`;
    };
    const mainImageUrl = room.images?.at(0)?.imageUrl || "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85";

    const checkDatesAndProceed = async (inD: Date | undefined, outD: Date | undefined) => {
        if (!inD || !outD) {
            errorToast(
                "Stay Dates Required",
                "Please select your check-in and check-out dates before proceeding to checkout."
            );
            return;
        }

        setIsChecking(true);
        try {
            const inIso = formatLocalIsoDate(inD);
            const outIso = formatLocalIsoDate(outD);

            const res = await apiFetch(`/api/rooms/${room.id}/availability?checkInDate=${inIso}&checkOutDate=${outIso}`);
            if (res.ok) {
                const data = await res.json();
                if (data.isAvailable === false) {
                    setAltRooms(data.alternativeRooms || []);
                    setModalInDate(inD);
                    setModalOutDate(outD);
                    setIsAvailabilityOpen(true);
                    return;
                }
            }
        } catch (err) {
            console.warn("[RoomCard] Availability check warning:", err);
        } finally {
            setIsChecking(false);
        }

        setIsAvailabilityOpen(false);
        router.push(buildCheckoutUrl(inD, outD));
    };

    const handleBookNow = async (e: React.MouseEvent) => {
        e.preventDefault();

        if (!checkInDate || !checkOutDate) {
            errorToast(
                "Stay Dates Required",
                "Please select your check-in and check-out dates before proceeding to checkout."
            );
            router.push(`/rooms/${room.id}`);
            return;
        }

        const inDate = parseDateString(checkInDate);
        const outDate = parseDateString(checkOutDate);
        await checkDatesAndProceed(inDate, outDate);
    };

    return (


        <article
            className={`
          group overflow-hidden rounded-2xl border border-border
          bg-card shadow-sm transition-all duration-300
          hover:-translate-y-1 hover:shadow-xl
          ${view === "list"
                    ? "md:grid md:grid-cols-[280px_1fr]"
                    : ""
                }
        `}
        >
            {/* Image */}
            <div
                className={`
            relative overflow-hidden
            ${view === "list"
                        ? "h-64 md:h-full"
                        : "h-64 sm:h-72"
                    }
          `}
            >
                <Image
                    src={mainImageUrl}
                    alt={`${room.name} at Velora Hotels`}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                    sizes={
                        view === "list"
                            ? "(max-width: 768px) 100vw, 280px"
                            : "(max-width: 768px) 100vw, 50vw"
                    }
                />

                <div className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent" />

                {!isBookable ? (
                    <div className="top-4 left-4 absolute bg-destructive/90 text-destructive-foreground backdrop-blur px-3 py-1.5 rounded-full font-semibold text-[10px] uppercase tracking-wider">
                        {room.status === "Maintenance" ? "Maintenance" : "Unavailable"}
                    </div>
                ) : preferenceMatch ? (
                    <div className="top-4 left-4 absolute bg-emerald-600/90 text-white backdrop-blur px-3 py-1.5 rounded-full font-semibold text-[10px] uppercase tracking-wider shadow-xs">
                        Matches Your Stay Preferences
                    </div>
                ) : room.isFeatured ? (
                    <div className="top-4 left-4 absolute bg-background/90 backdrop-blur px-3 py-1.5 rounded-full font-semibold text-[10px] text-foreground uppercase tracking-wider">
                        Featured
                    </div>
                ) : null}

                <button
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleFavorite(room.id, room.name);
                    }}
                    aria-label={isLoved ? `Remove ${room.name} from favorites` : `Save ${room.name} to favorites`}
                    title={isLoved ? "Remove from favorite rooms" : "Save to favorite rooms"}
                    className={`top-4 right-4 absolute flex justify-center items-center backdrop-blur-md rounded-full w-9 h-9 transition ${
                        isLoved
                            ? "bg-rose-500 text-white shadow-md hover:bg-rose-600 scale-105"
                            : "bg-black/30 hover:bg-background text-white hover:text-rose-500"
                    }`}
                >
                    <FiHeart className={`w-4 h-4 transition-transform ${isLoved ? "fill-current scale-110" : ""}`} />
                </button>
            </div>

            {/* Content */}
            <div className="flex flex-col p-5 sm:p-6">

                <div className="flex justify-between items-start gap-4">

                    <div>
                        <p className="font-semibold text-[10px] text-primary uppercase tracking-[0.18em]">
                            {room.category}
                        </p>

                        <h2 className="mt-1 font-semibold text-2xl tracking-tight hotel-display">
                            {room.name}
                        </h2>
                    </div>

                    <div className="text-right shrink-0">
                        <p className="font-semibold text-xl">
                            {formatCurrency(room.price)}
                        </p>

                        <p className="text-muted-foreground text-xs">
                            / night
                        </p>
                    </div>
                </div>

                {/* Rating */}
                <div className="flex items-center gap-2 mt-3 text-xs sm:text-sm">
                    <div className="flex items-center text-amber-500">
                        {[1, 2, 3, 4, 5].map((s) => (
                            <span
                                key={s}
                                className={
                                    (room.totalReviews || 0) > 0 && s <= Math.round(room.averageRating || 0)
                                        ? "text-amber-500"
                                        : "text-muted-foreground/30"
                                }
                            >
                                ★
                            </span>
                        ))}
                    </div>

                    <span className="font-semibold text-foreground">
                        {(room.totalReviews || 0) > 0 && room.averageRating > 0
                            ? room.averageRating.toFixed(1)
                            : "New"}
                    </span>

                    <span className="text-muted-foreground">
                        ({room.totalReviews || 0} reviews)
                    </span>
                </div>

                <p className="mt-4 text-muted-foreground text-sm line-clamp-2 leading-6">
                    {room.description}
                </p>

                {/* Room info */}
                <div className="flex flex-wrap gap-x-5 gap-y-2 mt-5 py-4 border-border border-y text-muted-foreground text-xs">

                    <span className="flex items-center gap-1.5">
                        <FiUsers className="w-4 h-4 text-primary" />
                        Up to {room.capacity} guest{room.capacity === 1 ? "" : "s"}
                    </span>

                    <span className="flex items-center gap-1.5">
                        <FiGrid className="w-4 h-4 text-primary" />
                        {room.size} sq m
                    </span>

                    <span className="flex items-center gap-1.5">
                        <FiHeart className="w-4 h-4 text-primary" />
                        <FcTodoList /> {/* add bed type and bed icons */}
                        {room.bedCount} {room.bedType}
                    </span>

                </div>

                {/* Amenities */}
                <div className="flex flex-wrap gap-2 mt-4">
                    {room.amenities
                        .slice(0, 4)
                        .map((amenity) => (
                            <span
                                key={amenity.id}
                                className="bg-muted px-2.5 py-1 rounded-full text-[11px] text-muted-foreground"
                            >
                                {amenity.name}
                            </span>
                        ))}
                </div>

                {/* Actions */}
                <div className="flex gap-3 mt-6">

                    <Link
                        href={`/rooms/${room.id}${queryStr}`}
                        className="flex flex-1 justify-center items-center px-4 py-3 border border-border hover:border-primary rounded-xl font-semibold hover:text-primary text-sm transition"
                    >
                        View Details
                    </Link>

                    {isBookable ? (
                        <button
                            type="button"
                            onClick={handleBookNow}
                            disabled={isChecking}
                            className="flex flex-1 justify-center items-center gap-2 bg-primary hover:bg-primary/90 px-4 py-3 rounded-xl font-semibold text-primary-foreground text-sm transition disabled:opacity-50"
                        >
                            {isChecking ? "Checking..." : "Book Now"}
                            <FiArrowRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled
                            className="flex flex-1 justify-center items-center gap-2 bg-muted px-4 py-3 rounded-xl font-medium text-muted-foreground text-sm cursor-not-allowed opacity-60"
                        >
                            Unavailable
                        </button>
                    )}

                </div>
            </div>

            <AvailabilityModal
                isOpen={isAvailabilityOpen}
                onClose={() => setIsAvailabilityOpen(false)}
                originalRoom={room}
                alternativeRooms={altRooms}
                checkInDate={modalInDate ?? parsedInDate}
                checkOutDate={modalOutDate ?? parsedOutDate}
                onDatesChange={(dIn, dOut) => {
                    setModalInDate(dIn);
                    setModalOutDate(dOut);
                }}
                onRecheck={() => checkDatesAndProceed(modalInDate ?? parsedInDate, modalOutDate ?? parsedOutDate)}
                isChecking={isChecking}
            />
        </article>
    );
};

export default RoomCard;