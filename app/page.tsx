import { Badge } from "@/shared/components/ui/badge"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/shared/components/ui/card"

const METRICS = [
    {
        title: "Upcoming shifts",
        value: "4",
        detail: "1 starts in the next 3 hours",
    },
    {
        title: "Pending swaps",
        value: "2",
        detail: "Both still waiting on manager approval",
    },
    {
        title: "Certified locations",
        value: "3",
        detail: "Coverage spans 2 operating time zones",
    },
]

const HOTSPOTS = [
    "Downtown Grill needs one closer on Friday night.",
    "West End has two overlapping availability conflicts.",
    "Airport team is fully staffed through the weekend.",
]

export default function Page() {
    return (
        <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
                <Badge variant="secondary" className="w-fit">
                    Live overview
                </Badge>
                <div className="flex max-w-3xl flex-col gap-2">
                    <h1 className="font-heading text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
                        Keep staffing balanced across every location.
                    </h1>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                        Monitor today&apos;s staffing load, resolve swaps faster, and spot
                        coverage issues before service begins.
                    </p>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {METRICS.map((metric) => (
                    <Card key={metric.title} className="rounded-3xl">
                        <CardHeader className="gap-2">
                            <CardDescription>{metric.title}</CardDescription>
                            <CardTitle className="text-3xl font-semibold">
                                {metric.value}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">{metric.detail}</p>
                        </CardContent>
                    </Card>
                ))}
            </section>

            <section className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
                <Card className="rounded-3xl">
                    <CardHeader className="gap-2">
                        <CardTitle className="text-xl">Coverage hotspots</CardTitle>
                        <CardDescription>
                            The areas that need the next scheduling decision.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {HOTSPOTS.map((item) => (
                            <div
                                key={item}
                                className="rounded-2xl border border-outline-variant/80 bg-background px-4 py-3 text-sm text-on-surface"
                            >
                                {item}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card className="rounded-3xl">
                    <CardHeader className="gap-2">
                        <CardTitle className="text-xl">Next check</CardTitle>
                        <CardDescription>
                            A short daily review to keep the board clean.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-sm text-on-surface">
                        <div className="rounded-2xl bg-secondary-container px-4 py-3 text-on-secondary-container">
                            Approve pending swaps before the 4:00 PM staffing lock.
                        </div>
                        <div className="rounded-2xl border border-outline-variant/80 px-4 py-3">
                            Confirm one backup closer for Downtown Grill.
                        </div>
                        <div className="rounded-2xl border border-outline-variant/80 px-4 py-3">
                            Review weekend availability updates from the airport crew.
                        </div>
                    </CardContent>
                </Card>
            </section>
        </div>
    )
}