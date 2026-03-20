"use client"

import * as React from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/shared/components/ui/sidebar"
import { useSession } from "@/lib/auth"
import { usePathname } from "next/navigation"
import { NavMain } from "./nav-main"
import { NavUser } from "./nav-user"
import { TeamSwitcher } from "./team-switcher"
import { NavProjects } from "./nav-projects"
import { NavSecondary } from "./nav-secondary"
import { NAV_ITEMS, PROJECTS, SECONDARY_ITEMS, TEAMS } from "./sidebar-config"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const role = (session?.user?.role as keyof typeof NAV_ITEMS) || "staff"
  const items = NAV_ITEMS[role] || NAV_ITEMS.staff

  // Mark active items based on pathname
  const navItemsWithActive = items.map(item => ({
    ...item,
    isActive: pathname === item.url || (items.some(sub => pathname === sub.url) ?? false)
  }))

  const user = {
    name: session?.user?.name || "User",
    email: session?.user?.email || "",
    avatar: "", // Add avatar URL if available in session
  }

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={TEAMS} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItemsWithActive} />
        <NavProjects projects={PROJECTS} />
        <NavSecondary items={SECONDARY_ITEMS} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}