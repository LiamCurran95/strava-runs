"use server";

import { signIn, signOut } from "@/auth";

export async function signInStravaAction() {
  await signIn("strava");
}

export async function signOutAction() {
  await signOut();
}
