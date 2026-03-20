import { staffService } from "@/data/services/staff-service/staff.service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { format, formatDistanceToNow, isAfter, parseISO } from "date-fns";
import { Calendar, Clock, MapPin, ArrowRightLeft, CheckCircle2, AlertCircle, RefreshCcw } from "lucide-react";
import Link from "next/link";
import { RefreshDashboard } from "./RefreshDashboard";

export async function StaffDashboard({ userId }: { userId: string }) {
  const shifts = await staffService().getAssignedShifts(userId);
  const availability = await staffService().getAvailability(userId);
  const actions = await staffService().getPendingActions(userId);

  const upcomingShift = shifts[0];
  const isShiftSoon = upcomingShift && 
    isAfter(parseISO(upcomingShift.startTime), new Date()) && 
    (parseISO(upcomingShift.startTime).getTime() - Date.now()) < 3 * 60 * 60 * 1000;

  return (
    <div className="flex flex-col gap-6">
      <RefreshDashboard />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-bold tracking-tight">Staff Dashboard</h2>
            <p className="text-muted-foreground text-sm">Your week at a glance.</p>
        </div>
        <Badge variant="outline" className="w-fit flex items-center gap-1.5 py-1 text-green-600 bg-green-50 border-green-200">
            <RefreshCcw className="h-3 w-3 animate-spin-slow" />
            Live
        </Badge>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Next Shift / All Shifts */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg">Upcoming Schedule</CardTitle>
              <CardDescription>Your next few assignments.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-primary hover:text-primary">
                <Link href="/staff/schedule">View Full Schedule</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {shifts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-2xl bg-muted/20">
                <div className="bg-muted rounded-full p-4 mb-4">
                    <Calendar className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <h3 className="font-semibold text-base mb-1">No upcoming shifts</h3>
                <p className="text-muted-foreground text-sm max-w-[250px] mb-4">Your schedule is currently empty. Check the shifts for available opportunities.</p>
                <Button variant="default" asChild>
                    <Link href="/staff/marketplace">Available Shifts</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {isShiftSoon && (
                    <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                            <div>
                                <p className="text-sm font-bold text-primary">Next shift starts soon!</p>
                                <p className="text-xs text-primary/80">Starts in {formatDistanceToNow(parseISO(upcomingShift.startTime))}</p>
                            </div>
                        </div>
                        <Badge variant="default" className="bg-primary text-primary-foreground">Check-in ready</Badge>
                    </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                    {shifts.slice(0, 4).map((shift) => (
                        <div key={shift.id} className="bg-muted/40 border border-outline-variant/30 flex flex-col gap-2 rounded-xl p-4 transition-all hover:bg-muted/60">
                            <div className="flex justify-between items-start">
                                <span className="font-semibold text-sm line-clamp-1">{shift.locationName || 'Location'}</span>
                                <Badge variant={shift.isPremium ? "secondary" : "outline"} className="text-[10px] uppercase">
                                    {shift.skillName || 'General'}
                                </Badge>
                            </div>
                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs flex items-center gap-1.5">
                                    <Clock className="h-3 w-3" />
                                    {format(parseISO(shift.startTime), "EEE, MMM d • h:mm a")}
                                </p>
                                <p className="text-muted-foreground text-xs flex items-center gap-1.5">
                                    <MapPin className="h-3 w-3" />
                                    {shift.locationName || 'Unknown Location'}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
            {/* Action Required */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Actions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {actions.length > 0 ? (
                            actions.map((action) => (
                                <Link 
                                    key={action.id} 
                                    href={action.link}
                                    className="flex items-start gap-3 p-3 rounded-lg border border-blue-100 bg-blue-50/50 hover:bg-blue-50 transition-colors"
                                >
                                    <ArrowRightLeft className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium text-blue-900 leading-tight">{action.message}</p>
                                        <p className="text-[10px] text-blue-700 uppercase font-bold tracking-tight">Review Swap</p>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className="flex items-center gap-3 p-3 rounded-lg border border-green-100 bg-green-50/50">
                                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                                <span className="text-sm font-medium text-green-900">All clear</span>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Availability Summary */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Availability</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Status</span>
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Active</Badge>
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs">
                                <span>Recurring rules</span>
                                <span className="font-semibold">{availability.filter(a => !a.specificDate).length}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span>Specific overrides</span>
                                <span className="font-semibold">{availability.filter(a => !!a.specificDate).length}</span>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" className="w-full text-xs" asChild>
                            <Link href="/staff/availability">Manage availability</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}