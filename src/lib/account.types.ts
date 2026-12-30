export type ActivationStatus = "active" | "suspended";
export type PaymentKind = "deposit" | "verification";

export type Profile = {
  id: string;
  fullName: string;
  phone: string;
  balance: number;
  activationStatus: ActivationStatus;
  verifiedAt: string | null;
  createdAt: string;
};

export type Payment = {
  id: string;
  kind: PaymentKind;
  amount: number;
  phone: string;
  reference: string;
  status: string;
  providerReference: string | null;
  createdAt: string;
};

export type Withdrawal = {
  id: string;
  amount: number;
  phone: string;
  status: string;
  createdAt: string;
  paidAt: string | null;
  userName?: string;
  userPhone?: string;
};

export type DashboardData = {
  profile: Profile;
  payments: Payment[];
  withdrawals: Withdrawal[];
  verificationFee: number;
};

export type AdminData = {
  users: Profile[];
  payments: Array<Payment & { userName: string; userPhone: string }>;
  withdrawals: Withdrawal[];
  verificationFee: number;
};

export type ActionResult = {
  ok: boolean;
  message: string;
};
