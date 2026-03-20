'use client';

import * as React from 'react';
import { getStaffListAction } from '@/features/users/actions/staff-management-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Input } from '@/shared/components/ui/input';
import { Search, User, MapPin, Award, Loader2 } from 'lucide-react';
import { UserAvatar } from '@/shared/components/UserAvatar';

export default function ManagerStaffPage() {
    const [staff, setStaff] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [searchQuery, setSearchQuery] = React.useState('');

    React.useEffect(() => {
        async function loadStaff() {
            try {
                const data = await getStaffListAction();
                setStaff(data);
            } catch (error) {
                console.error('Failed to load staff list:', error);
            } finally {
                setIsLoading(false);
            }
        }
        loadStaff();
    }, []);

    const filteredStaff = staff.filter(s => 
        (s.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Staff Directory</h1>
                    <p className="text-muted-foreground">
                        Manage certifications and skills for staff members at your locations.
                    </p>
                </div>
            </div>

            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search staff..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredStaff.map((person) => (
                        <Card key={person.id} className="overflow-hidden hover:shadow-md transition-shadow">
                            <CardHeader className="pb-3 bg-muted/20 border-b">
                                <div className="flex items-center gap-3">
                                    <UserAvatar name={person.name || person.email} />
                                    <div className="flex flex-col min-w-0">
                                        <span className="font-bold text-base truncate">{person.name || person.email.split('@')[0]}</span>
                                        <span className="text-xs text-muted-foreground truncate">{person.email}</span>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-4">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                        <Award className="h-3 w-3" />
                                        Skills
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {person.skills.length > 0 ? (
                                            person.skills.map((skill: string) => (
                                                <Badge key={skill} variant="secondary" className="text-[10px] bg-blue-50 text-blue-700 border-blue-100 uppercase">
                                                    {skill}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-xs text-muted-foreground italic">No skills listed</span>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                        <MapPin className="h-3 w-3" />
                                        Certified Locations
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {person.locationNames.map((loc: string) => (
                                            <Badge key={loc} variant="outline" className="text-[10px] uppercase font-bold">
                                                {loc}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {filteredStaff.length === 0 && (
                        <div className="col-span-full py-24 text-center border-2 border-dashed rounded-3xl bg-muted/10">
                            <User className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold">No staff found</h3>
                            <p className="text-muted-foreground text-sm">Try adjusting your search query.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
