import {
  ArrowLeftRight,
  BarChart3,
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

export const NAV_ITEMS = {
  admin: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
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
    { title: "Overview", url: "/dashboard", icon: LayoutDashboard },
    { title: "Shift Builder", url: "/manager/schedule", icon: Calendar },
    { title: "Staff List", url: "/manager/staff", icon: Users },
    { title: "Swap Requests", url: "/manager/swaps", icon: ArrowLeftRight },
    { title: "Labor Analytics", url: "/manager/reports", icon: BarChart3 },
  ],
  staff: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "My Schedule", url: "/staff/schedule", icon: Calendar },
    { title: "Shift Marketplace", url: "/staff/marketplace", icon: Briefcase },
    { title: "My Availability", url: "/staff/availability", icon: Clock },
  ],
}

import { Briefcase } from "lucide-react"

export const PROJECTS = [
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

export const SECONDARY_ITEMS = [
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

export const TEAMS = [
  {
    name: "Coastal Eats",
    logo: Command,
    plan: "Enterprise",
  }
]