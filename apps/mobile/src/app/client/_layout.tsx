import { AreaStack } from "@/components/Guard";
// Staff can also look at the client side, as on the website
export default function Layout() { return <AreaStack roles={["INVESTOR", "STAFF", "MANAGER", "ADMIN"]} />; }
