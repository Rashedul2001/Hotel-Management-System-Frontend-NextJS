import { redirect } from "next/navigation";

export default function RedirectNewReservationPage() {
  redirect("/pms/reservations");
}
