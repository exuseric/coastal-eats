import {getSession} from '@/lib/auth';
import {Separator} from '@/shared/components/ui/separator';
import {SidebarTrigger} from '@/shared/components/ui/sidebar';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator
} from '@/shared/components/ui/breadcrumb';
import {NotificationCenter} from '@/shared/components/NotificationCenter';
import {getNotificationsAction} from '@/shared/actions/notification-actions';


export async function Header() {
  const session = await getSession()

  if (!session) {
    return null
  }

  const notifications = await getNotificationsAction();

  return (
    <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center bg-background justify-between gap-2 border-b px-4">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/dashboard">
                Coastal Eats
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>Dashboard</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-4">
        <NotificationCenter notifications={notifications} />
        <Separator orientation="vertical" className="h-4" />
      </div>
    </header>
  )
}