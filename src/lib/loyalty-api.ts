import { apiFetch } from "@/lib/api";

export interface LoyaltyTierRule {
  name: string;
  label: string;
  minLifetimePoints: number;
  minCompletedStays: number;
  discountPercentage: number;
  earnMultiplier: number;
  isVipTier: boolean;
  manualOnly: boolean;
  perks: string[];
}

export interface LoyaltyProgramSettings {
  basePointsPer1000Bdt: number;
  bdtPerPointRedeem: number;
  maxRedeemPercentage: number;
  minRedeemPoints: number;
  frontDeskGoodwillCap: number;
  tiers: LoyaltyTierRule[];
}

export interface LoyaltyTransaction {
  id: string;
  bookingId?: string | null;
  transactionType: "Earn" | "Redeem" | "Bonus" | "Adjust" | "Refund" | string;
  pointsDelta: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface LoyaltyMemberSummary {
  userId: string;
  membershipNumber: string;
  loyaltyTier: string;
  isVip: boolean;
  isVipOverride: boolean;
  vipNotes?: string | null;
  loyaltyPoints: number;
  lifetimePoints: number;
  completedStays: number;
  discountPercentage: number;
  earnMultiplier: number;
  nextTier?: string | null;
  pointsToNextTier: number;
  staysToNextTier: number;
  progressPercentage: number;
  activePerks: string[];
  program: LoyaltyProgramSettings;
  recentTransactions: LoyaltyTransaction[];
}

export interface LoyaltyCheckoutQuote {
  loyaltyTier: string;
  isVip: boolean;
  membershipNumber: string;
  availablePoints: number;
  roomSubtotal: number;
  offerDiscountPercentage: number;
  offerDiscountAmount: number;
  tierDiscountPercentage: number;
  tierDiscountAmount: number;
  appliedDiscountSource: "Offer" | "LoyaltyTier" | "None" | string;
  appliedDiscountPercentage: number;
  appliedDiscountAmount: number;
  subtotalAfterBestDiscount: number;
  maxRedeemablePoints: number;
  minRedeemPoints: number;
  bdtPerPointRedeem: number;
  pointsRedeemed: number;
  pointsDiscountAmount: number;
  finalPayableTotal: number;
  estimatedPointsToEarn: number;
}

export const DEFAULT_LOYALTY_PROGRAM: LoyaltyProgramSettings = {
  basePointsPer1000Bdt: 10,
  bdtPerPointRedeem: 1,
  maxRedeemPercentage: 50,
  minRedeemPoints: 100,
  frontDeskGoodwillCap: 500,
  tiers: [
    {
      name: "Guest",
      label: "Standard Member",
      minLifetimePoints: 0,
      minCompletedStays: 0,
      discountPercentage: 0,
      earnMultiplier: 1.0,
      isVipTier: false,
      manualOnly: false,
      perks: [
        "Saved room, bed, and floor preferences",
        "Earn 10 points per ৳1,000 spent on completed stays",
        "Redeem points at online checkout (1 pt = ৳1)",
      ],
    },
    {
      name: "Silver",
      label: "Silver Member",
      minLifetimePoints: 1000,
      minCompletedStays: 2,
      discountPercentage: 5,
      earnMultiplier: 1.1,
      isVipTier: false,
      manualOnly: false,
      perks: [
        "5% automatic member discount on stays",
        "1.1x loyalty points earn multiplier",
        "Priority room allocation & waitlist",
      ],
    },
    {
      name: "Gold",
      label: "Gold VIP",
      minLifetimePoints: 3000,
      minCompletedStays: 5,
      discountPercentage: 10,
      earnMultiplier: 1.25,
      isVipTier: true,
      manualOnly: false,
      perks: [
        "10% automatic VIP member discount on stays",
        "1.25x loyalty points earn multiplier",
        "Priority check-in & complimentary late check-out (subject to availability)",
        "Welcome in-room hospitality amenity",
      ],
    },
    {
      name: "Platinum",
      label: "Platinum Elite VIP",
      minLifetimePoints: 7500,
      minCompletedStays: 10,
      discountPercentage: 15,
      earnMultiplier: 1.5,
      isVipTier: true,
      manualOnly: false,
      perks: [
        "15% automatic Elite discount on stays",
        "1.5x loyalty points earn multiplier",
        "Complimentary 1-tier room upgrade upon availability",
        "Guaranteed priority check-in & flexible late check-out",
      ],
    },
    {
      name: "VIP",
      label: "Executive / Invited VIP",
      minLifetimePoints: 0,
      minCompletedStays: 0,
      discountPercentage: 20,
      earnMultiplier: 2.0,
      isVipTier: true,
      manualOnly: true,
      perks: [
        "20% Executive VIP privilege discount on stays",
        "2.0x loyalty points earn multiplier",
        "Protected VIP status with custom hospitality instructions",
        "Dedicated concierge attention & highest upgrade priority",
      ],
    },
  ],
};

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.message === "string" && body.message.trim()) {
      return body.message;
    }
  } catch {
    // ignore JSON error
  }
  return `${fallback} (${res.status})`;
}

export async function getLoyaltyProgram(): Promise<LoyaltyProgramSettings> {
  const res = await apiFetch("/api/loyalty/program", { cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res, "Failed to load loyalty program"));
  return res.json();
}

export async function updateLoyaltyProgram(
  settings: LoyaltyProgramSettings
): Promise<LoyaltyProgramSettings> {
  const res = await apiFetch("/api/loyalty/program", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  if (!res.ok) throw new Error(await parseError(res, "Failed to update loyalty program"));
  return res.json();
}

export async function getMyLoyaltySummary(): Promise<LoyaltyMemberSummary> {
  const res = await apiFetch("/api/loyalty/me", { cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res, "Failed to load membership rewards"));
  return res.json();
}

export async function getCheckoutLoyaltyQuote(params: {
  roomId: string;
  checkInDate: string; // YYYY-MM-DD or DD/MM/YYYY handled below? Wait backend expects YYYY-MM-DD DateOnly!
  checkOutDate: string;
  offerId?: number;
  pointsToRedeem?: number;
}): Promise<LoyaltyCheckoutQuote> {
  const qs = new URLSearchParams();
  qs.set("roomId", params.roomId);
  qs.set("checkInDate", params.checkInDate);
  qs.set("checkOutDate", params.checkOutDate);
  if (params.offerId) qs.set("offerId", String(params.offerId));
  if (params.pointsToRedeem && params.pointsToRedeem > 0) {
    qs.set("pointsToRedeem", String(params.pointsToRedeem));
  }
  const res = await apiFetch(`/api/loyalty/quote?${qs.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res, "Failed to calculate loyalty quote"));
  return res.json();
}
