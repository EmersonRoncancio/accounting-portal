import { AUTHENTICATED_HOME_PATH } from "@/features/auth/route-policy";
import { getFinanceRouteUserId } from "@/features/finance/data/route-user";
import { redirect } from "next/navigation";

export default async function Home() {
  await getFinanceRouteUserId();
  redirect(AUTHENTICATED_HOME_PATH);
}
