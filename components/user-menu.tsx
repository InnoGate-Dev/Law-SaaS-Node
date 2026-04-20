"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Home, LogOut, Settings, CreditCard } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { signOut } from "@/app/(login)/actions";
import { useRouter } from "next/navigation";
import { User } from "@/lib/db/schema";
import useSWR, { mutate } from "swr";
import { ThemeToggle } from "@/components/theme-toggle";

const fetcher = async (url: string) => {
  try {
    const res = await fetch(url);
    // If API returns a non-2xx status, try to parse helpful error info, but
    // don't throw — return `null` so the UI can gracefully show unauthenticated state.
    if (!res.ok) {
      try {
        const errBody = await res.json();
        console.error("API error fetching", url, errBody);
      } catch (parseErr) {
        console.error("API error fetching", url, "status:", res.status);
      }
      return null;
    }
    const data = await res.json();
    return data;
  } catch (err) {
    // Network or other unexpected error — log and return null so UI remains usable.
    console.error("Network error fetching", url, err);
    return null;
  }
};

interface UserMenuProps {
  showName?: boolean;
}

export function UserMenu({ showName = false }: UserMenuProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Use a more defensive type here and avoid revalidating on focus to reduce
  // spurious network activity. The `fetcher` already normalizes errors to `null`.
  const { data: user, error } = useSWR<User | null>("/api/user", fetcher, {
    revalidateOnFocus: false,
  });
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    mutate("/api/user");
    router.push("/");
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        {/* <Link
          href="/pricing"
          className="text-sm font-medium text-muted-foreground hover:text-foreground mr-1"
        >
          Pricing
        </Link> */}
        <ThemeToggle />
        <Button
          asChild
          className="rounded-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-8 px-4 text-xs ml-1"
        >
          <Link href="/sign-up">Sign Up</Link>
        </Button>
      </div>
    );
  }

  return (
    <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
      <DropdownMenuTrigger asChild>
        <div
          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer hover:bg-muted transition-all ${showName ? "w-full" : ""}`}
        >
          <Avatar className="size-8">
            <AvatarImage alt={user.name || ""} />
            <AvatarFallback className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium">
              {(user.email || user.name || "")
                .split(/\s+/)
                .filter(Boolean)
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          {showName && (
            <div className="flex-1 min-w-0 pr-1 text-left">
              <p className="text-sm font-medium text-foreground truncate">
                {user.name || "User"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          )}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[200px] flex flex-col gap-1 rounded-xl p-2"
      >
        <div className="flex items-center justify-between px-2 py-1.5 mb-1">
          <span className="text-xs font-semibold text-muted-foreground">
            Theme
          </span>
          <ThemeToggle />
        </div>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild className="rounded-lg cursor-pointer">
          <Link href="/chat" className="flex w-full items-center">
            <Home className="mr-2 size-4" />
            <span>Chat</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="rounded-lg cursor-pointer">
          <Link href="/dashboard" className="flex w-full items-center">
            <Settings className="mr-2 size-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>

        {/* <DropdownMenuItem asChild className="rounded-lg cursor-pointer">
          <Link href="/pricing" className="flex w-full items-center">
            <CreditCard className="mr-2 size-4" />
            <span>Pricing</span>
          </Link>
        </DropdownMenuItem> */}

        <DropdownMenuSeparator />

        <form action={handleSignOut} className="w-full">
          <button type="submit" className="flex w-full">
            <DropdownMenuItem className="w-full flex-1 cursor-pointer rounded-lg text-red-500 focus:text-red-500 dark:text-red-400 dark:focus:text-red-400">
              <LogOut className="mr-2 size-4" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
