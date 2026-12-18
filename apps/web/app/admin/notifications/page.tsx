import { requireStaff } from "@/lib/session";
import { NotificationList } from "@/components/NotificationList";
export default async function Page() { await requireStaff(); return <NotificationList />; }
