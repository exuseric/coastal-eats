"use client"

import * as React from "react"
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Calendar,
  Clock,
  History,
  LayoutDashboard,
  MapPin,
  Settings,
  Users,
  Command,
  LifeBuoy,
  Send,
  Frame,
  PieChart,
  Map,
} from "lucide-react"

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

const NAV_ITEMS = {
  admin: [
    { title: "Dashboard", url: "/", icon: LayoutDashboard },
    { 
      title: "Organization", 
      url: "/admin/org", 
      icon: Command,
      items: [
        { title: "General", url: "/admin/org/general" },
        { title: "Teams", url: "/admin/org/teams" },
        { title: "Billing", url: "/admin/org/billing" },
      ]
    },
    { 
      title: "Locations", 
      url: "/admin/locations", 
      icon: MapPin,
      items: [
        { title: "All Locations", url: "/admin/locations" },
        { title: "Add Location", url: "/admin/locations/new" },
      ]
    },
    { title: "Staff Directory", url: "/admin/staff", icon: Users },
    { title: "Audit Logs", url: "/admin/audit", icon: History },
    { title: "Settings", url: "/admin/settings", icon: Settings },
  ],
  manager: [
    { title: "Overview", url: "/", icon: LayoutDashboard },
    { title: "Shift Builder", url: "/manager/schedule", icon: Calendar },
    { title: "Staff List", url: "/manager/staff", icon: Users },
    { title: "Swap Requests", url: "/manager/swaps", icon: ArrowLeftRight },
    { title: "Labor Analytics", url: "/manager/reports", icon: BarChart3 },
  ],
  staff: [
    { title: "Dashboard", url: "/", icon: LayoutDashboard },
    { title: "My Schedule", url: "/staff/schedule", icon: Calendar },
    { title: "Shift Marketplace", url: "/staff/marketplace", icon: Briefcase },
    { title: "My Availability", url: "/staff/availability", icon: Clock },
  ],
}

const PROJECTS = [
  {
    name: "Coastal Eats Main",
    url: "#",
    icon: Frame,
  },
  {
    name: "Operations Dashboard",
    url: "#",
    icon: PieChart,
  },
  {
    name: "Logistics",
    url: "#",
    icon: Map,
  },
]

const SECONDARY_ITEMS = [
  {
    title: "Support",
    url: "#",
    icon: LifeBuoy,
  },
  {
    title: "Feedback",
    url: "#",
    icon: Send,
  },
]

const TEAMS = [
  {
    name: "Coastal Eats",
    logo: Command,
    plan: "Enterprise",
  }
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const role = (session?.user?.role as keyof typeof NAV_ITEMS) || "staff"
  const items = NAV_ITEMS[role] || NAV_ITEMS.staff

  // Mark active items based on pathname
  const navItemsWithActive = items.map(item => ({
    ...item,
    isActive: pathname === item.url || (item.items?.some(sub => pathname === sub.url) ?? false)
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