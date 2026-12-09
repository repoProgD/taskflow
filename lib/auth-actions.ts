// lib/auth-actions.ts
"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { getPrisma } from "@/lib/prisma";
import { signIn, signOut } from "@/auth";

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type RegisterState = {
  errors?: {
    name?: string[];
    email?: string[];
    password?: string[];
  };
  message?: string | null;
};

export async function register(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = RegisterSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "Missing or invalid fields.",
    };
  }

  const { name, email, password } = parsed.data;

  try {
    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return { errors: { email: ["This email is already registered."] } };
    }

    // Hash the password: it is never stored as plaintext.
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.create({ data: { name, email, passwordHash } });
  } catch (error) {
    console.error("register failed:", error);
    return { message: "Could not create the account. Try again later." };
  }

  // redirect() must be outside try/catch.
  redirect("/login");
}

export async function authenticate(
  _prevState: string | undefined,
  formData: FormData,
) {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return error.type === "CredentialsSignin"
        ? "Invalid email or password."
        : "Something went wrong.";
    }
    throw error; // let Next.js handle the redirect
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
