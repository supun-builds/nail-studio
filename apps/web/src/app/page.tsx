import { redirect } from "next/navigation";

// The studio is the whole product for now. The home page arrives in Phase 2.
export default function Home() {
  redirect("/studio");
}
