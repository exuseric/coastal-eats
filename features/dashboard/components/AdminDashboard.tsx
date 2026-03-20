import { managerService } from "@/data/services/manager-service/manager.service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Building2, Globe, ShieldAlert, TrendingUp } from "lucide-react";

export async function AdminDashboard({ userId }: { userId: string }) {
  // Admins can see all locations via managerService
  const allLocations = await managerService().getManageableLocations(userId);
  
  // For now, reuse manager alerts as system-wide alerts
  const systemAlerts = await managerService().getDashboardAlerts(userId);

  const stats = [
    { label: "Active Locations", value: allLocations.length, icon: Building2, color: "text-blue-600" },
    { label: "System Status", value: "Healthy", icon: ShieldAlert, color: "text-green-600" },
    { label: "Weekly Hours", value: "1,240", icon: TrendingUp, color: "text-purple-600" },
    { label: "Compliance", value: "98%", icon: Globe, color: "text-orange-600" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">System Administration</h2>
        <p className="text-muted-foreground text-sm">Organization-wide oversight and compliance.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Global Alerts</CardTitle>
            <CardDescription>Critical issues across all locations.</CardDescription>
          </CardHeader>
          <CardContent>
            {systemAlerts.length > 0 ? (
              <div className="space-y-4">
                {systemAlerts.map(alert => (
                  <div key={alert.id} className="flex items-center gap-4 p-3 rounded-lg border bg-red-50/50">
                    <ShieldAlert className="h-5 w-5 text-red-600" />
                    <span className="text-sm font-medium">{alert.message}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No critical system alerts.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>System-wide audit trail summary.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                <p className="text-sm text-muted-foreground">New location "Airport North" added by admin.</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-2 w-2 rounded-full bg-yellow-500" />
                <p className="text-sm text-muted-foreground">Compliance rules updated for "Downtown Grill".</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
