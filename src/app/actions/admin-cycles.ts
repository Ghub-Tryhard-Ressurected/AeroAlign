"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createCycle(formData: FormData) {
  const name = formData.get("name") as string;
  const phase = formData.get("phase") as string;
  const windowOpen = formData.get("window_open") as string;
  const windowClose = formData.get("window_close") as string;

  if (!name || !phase || !windowOpen || !windowClose) {
    return "All fields are required.";
  }

  const supabase = await createClient();

  // Basic check for admin role
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated.";
  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (profile?.role !== "Admin") return "Unauthorized.";

  const { error } = await supabase.from("cycles").insert({
    name,
    phase,
    window_open: new Date(windowOpen).toISOString(),
    window_close: new Date(windowClose).toISOString(),
  });

  if (error) return error.message;

  revalidatePath("/admin/cycles");
  revalidatePath("/admin");
  revalidatePath("/employee");
  revalidatePath("/manager");
  return null;
}

export async function updateCyclePhase(cycleId: string, phase: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated.";
  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (profile?.role !== "Admin") return "Unauthorized.";

  const { error } = await supabase.from("cycles").update({ phase }).eq("id", cycleId);
  if (error) return error.message;

  revalidatePath("/admin/cycles");
  revalidatePath("/admin");
  revalidatePath("/employee");
  revalidatePath("/manager");
  return null;
}

export async function updateCycleWindow(cycleId: string, windowOpen: string, windowClose: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated.";
  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (profile?.role !== "Admin") return "Unauthorized.";

  const { error } = await supabase.from("cycles").update({
    window_open: new Date(windowOpen).toISOString(),
    window_close: new Date(windowClose).toISOString(),
  }).eq("id", cycleId);

  if (error) return error.message;

  revalidatePath("/admin/cycles");
  revalidatePath("/admin");
  revalidatePath("/employee");
  revalidatePath("/manager");
  return null;
}
