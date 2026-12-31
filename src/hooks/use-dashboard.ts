import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getDashboard } from "@/lib/account.functions";
import { checkPendingPayments } from "@/lib/payment-status.functions";

export const dashboardKey = (accessToken: string | undefined) => ["dashboard", accessToken] as const;

// One shared query so the balance, verification status and fee match on every account page.
export function useDashboard(accessToken: string | undefined, refetchInterval = 15000) {
  const fetchDashboard = useServerFn(getDashboard);
  const checkPayments = useServerFn(checkPendingPayments);
  return useQuery({
    queryKey: dashboardKey(accessToken),
    enabled: Boolean(accessToken),
    refetchInterval,
    queryFn: async () => {
      if (!accessToken) throw new Error("Hakuna session.");
      try { await checkPayments({ data: { accessToken } }); } catch { /* Provider failure must not hide confirmed account data. */ }
      return fetchDashboard({ data: { accessToken } });
    },
  });
}
