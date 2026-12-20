import { PaymentPlan, PlanDuration } from "./paymentPlan";

export type PaymentStatus = "pending" | "verified" | "failed";

export interface PaymentUserSummary {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    plan_expiry_date: string | null;
}

export interface AdminPayment {
    id: string;
    user_id: string;
    payment_plan_id: string;
    status: PaymentStatus;
    payment_plan: PaymentPlan | null;
    user: PaymentUserSummary | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface AdminPaymentPagination {
    total: number;
    page: number;
    per_page: number;
}

export interface AdminPaymentsListApiResponse {
    success: boolean;
    message: string;
    data: AdminPayment[] | null;
    pagination: AdminPaymentPagination | null;
}

export type PaymentDurationFilter = PlanDuration | "";
