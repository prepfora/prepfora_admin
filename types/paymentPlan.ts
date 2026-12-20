export type PlanDuration = "monthly" | "yearly";

export interface PaymentPlan {
    id: string;
    name: string;
    description: string;
    benefits: string[];
    duration: PlanDuration;
    amount: number;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
}

export interface CreatePaymentPlanPayload {
    name: string;
    description: string;
    benefits: string[];
    duration: PlanDuration;
    amount: number;
    is_active?: boolean;
}

export type UpdatePaymentPlanPayload = Partial<CreatePaymentPlanPayload>;

export interface PaymentPlanPagination {
    total: number;
    page: number;
    per_page: number;
}

export interface PaymentPlansListApiResponse {
    success: boolean;
    message: string;
    data: PaymentPlan[] | null;
    pagination: PaymentPlanPagination | null;
}

export interface PaymentPlanApiResponse {
    success: boolean;
    message: string;
    data: PaymentPlan | null;
}
