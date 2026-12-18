import type { Metadata } from "next";

import { ProfilePage } from "@/components/profile/profile-page";

export const metadata: Metadata = { title: "Profil" };

export default function Profile() {
  return <ProfilePage />;
}
