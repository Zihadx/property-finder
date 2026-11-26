"use client";

import { usePathname } from "next/navigation";
import { ChatWidget } from "./chat-widget";

/** The public-site assistant has no place on the agency desk or auth screens. */
export function ChatWidgetGate() {
  const pathname = usePathname();
  if (pathname.startsWith("/dashboard") || pathname === "/login" || pathname === "/signup") return null;
  return <ChatWidget />;
}
