import { managerService } from "@/data/services/manager-service/manager.service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { formatDistanceToNow, startOfISOWeek } from "date-fns";
import { AlertCircle, CheckCircle2, MapPin, Users, RefreshCcw, ShieldAlert, Scale } from "lucide-react";
import Link from "next/link";
import { RefreshDashboard } from "./RefreshDashboard";
import { ComplianceTable } from "./ComplianceTable";
import { FairnessChart } from "./FairnessChart";

export async function ManagerDashboard({ userId }: { userId: string }) {
  const weekStart = startOfISOWeek(new Date()).toISOString();
  
  const [activeShifts, locations, alerts] = await Promise.all([
    managerService().getActiveShifts(userId),
    managerService().getManageableLocations(userId),
    managerService().getDashboardAlerts(userId),
  ]);

  // For the initial dashboard view, we'll show compliance/fairness for the first location
  const defaultLocationId = locations[0]?.id;
  
  const [complianceReport, fairnessStats] = defaultLocationId ? await Promise.all([
    managerService().getComplianceReport({ managerId: userId, locationId: defaultLocationId, weekStartIso: weekStart }),
    managerService().getFairnessAnalytics({ managerId: userId, locationId: defaultLocationId, weekStartIso: weekStart }),
  ]) : [null, { stats: [], summary: { avgHours: 0 } }];

  return (
    <div className="flex flex-col gap-6">
      <RefreshDashboard />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Manager Dashboard</h2>
          <p className="text-muted-foreground text-sm">Real-time overview of your operations.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1.5 py-1">
            <MapPin className="h-3.5 w-3.5" />
            {locations.length} Locations
          </Badge>
          <Badge variant="outline" className="flex items-center gap-1.5 py-1 text-green-600 bg-green-50 border-green-200">
            <RefreshCcw className="h-3 w-3 animate-spin-slow" />
            Live
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="insights">Labor Insights</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6 pt-4">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Live Status */}
            <Card className="md:col-span-2 border-outline-variant/30">
              <CardHeader>
                <CardTitle className="text-lg">On-Duty Now</CardTitle>
                <CardDescription>Staff currently clocked in across your locations.</CardDescription>
              </CardHeader>
              <CardContent>
                {activeShifts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-2xl bg-muted/20">
                    <div className="bg-muted rounded-full p-4 mb-4">
                        <Users className="h-8 w-8 text-muted-foreground/40" />
                    </div>
                    <h3 className="font-semibold text-base mb-1">No active shifts</h3>
                    <p className="text-muted-foreground text-sm max-w-[250px]">The floor is currently quiet. New shifts will appear here as they begin.</p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeShifts.map((shift) => (
                      <div key={shift.id} className="bg-muted/40 border border-outline-variant/30 flex flex-col gap-2 rounded-xl p-4 transition-colors hover:bg-muted/60">
                          <div className="flex justify-between items-start">
                            <span className="font-semibold text-sm">{shift.assignedUserName || 'Unassigned'}</span>
                            <Badge variant="secondary" className="text-[10px] uppercase tracking-wider px-2 py-0">
                              {shift.skillName}
                            </Badge>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground text-xs flex items-center gap-1.5">
                              <MapPin className="h-3 w-3" />
                              {shift.locationName}
                            </p>
                            <p className="text-muted-foreground text-xs italic">
                              Ends in {formatDistanceToNow(new Date(shift.endTime))}
                            </p>
                          </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Alerts & Status */}
            <Card className="border-outline-variant/30">
              <CardHeader>
                <CardTitle className="text-lg">Alerts & Status</CardTitle>
                <CardDescription>Immediate issues requiring attention.</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="space-y-3">
                    {alerts.length > 0 ? (
                      alerts.map((alert) => (
                        <Link 
                          key={alert.id} 
                          href={alert.link}
                          className="flex items-start gap-3 p-3 rounded-lg border border-red-100 bg-red-50/50 hover:bg-red-50 transition-colors"
                        >
                          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-red-900 leading-tight">{alert.message}</p>
                            <p className="text-[10px] text-red-700 uppercase font-bold tracking-tight">Tap to Resolve</p>
                          </div>
                        </Link>
                      ))
                    ) : (
                      <div className="flex items-center gap-3 p-3 rounded-lg border border-green-100 bg-green-50/50">
                        <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                        <span className="text-sm font-medium text-green-900">All locations are green</span>
                      </div>
                    )}
                    
                    <div className="pt-4 border-t">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Location Health</p>
                      <div className="space-y-3">
                        {locations.map(loc => (
                          <div key={loc.id} className="flex items-center justify-between">
                            <span className="text-xs font-medium">{loc.name}</span>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-green-500 w-full" />
                              </div>
                              <span className="text-[10px] text-muted-foreground font-mono">100%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                 </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6 pt-4">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Compliance Section */}
            <Card className="border-outline-variant/30">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 text-primary" />
                    Compliance Report
                  </CardTitle>
                  <CardDescription>Violations and labor law risks for this week.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <ComplianceTable violations={complianceReport ?? []} />
              </CardContent>
            </Card>

            {/* Fairness Section */}
            <Card className="border-outline-variant/30">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Scale className="h-5 w-5 text-primary" />
                    Fairness Distribution
                  </CardTitle>
                  <CardDescription>Weekly hour allocation across your team.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <FairnessChart stats={fairnessStats.stats} avgHours={fairnessStats.summary.avgHours} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}