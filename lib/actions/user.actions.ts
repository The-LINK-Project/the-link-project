"use server";

import { connectToDatabase } from "@/lib/database";

import User from "@/lib/database/models/user.model";
import { auth } from "@clerk/nextjs/server";
import { cache } from "react";
import { requireAdmin } from "@/lib/auth";
import { ensureUserRow } from "@/lib/userSync";

// Webhook-driven create/update/delete live in lib/userSync.ts — they must not
// be server actions, since actions are public endpoints and the webhook has
// its own svix-signature auth.

// Memoized per request via React cache(): repeated ensureUser()/getCurrentUser()
// calls within a single render or server action resolve the user only once.
// The work itself is in lib/userSync.ts, which takes the Clerk ID as an
// argument: exported from here it would be a public endpoint making rows for
// any ID a caller chose.
const resolveUser = cache(async () => {
    const { userId: clerkUserId } = await auth();

    if (!clerkUserId) {
        throw new Error("Not authenticated");
    }

    return ensureUserRow(clerkUserId);
});

export async function ensureUser() {
    return resolveUser();
}

export async function getCurrentUser() {
    return ensureUser();
}

export async function getAllUsers() {
    await requireAdmin();
    try {
        await connectToDatabase();

        const users = await User.find({}).sort({ createdAt: -1 });
        return JSON.parse(JSON.stringify(users));
    } catch (error) {
        console.log(error);
        throw error;
    }
}

export async function getUserStats() {
    // Admin-only read (the admin dashboard's user counts). Guarded outside the
    // try so the auth failure isn't swallowed into the default zero stats.
    await requireAdmin();
    try {
        await connectToDatabase();

        const totalUsers = await User.countDocuments();
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const newUsersThisWeek = await User.countDocuments({
            createdAt: { $gte: oneWeekAgo },
        });

        return {
            totalUsers,
            newUsersThisWeek,
        };
    } catch (error) {
        console.log(error);
        return {
            totalUsers: 0,
            newUsersThisWeek: 0,
        };
    }
}
