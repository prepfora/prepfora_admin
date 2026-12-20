"use client";

import httpService, { tokenStorage } from "@/config/httpService";
import { URLS } from "@/config/urls";
import {
    AdminPayment,
    AdminPaymentPagination,
    AdminPaymentsListApiResponse,
    PaymentStatus,
} from "@/types/payment";
import { PlanDuration } from "@/types/paymentPlan";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export interface UseGetAdminPaymentsParams {
    page?: number;
    limit?: number;
    status?: PaymentStatus | "";
    duration?: PlanDuration | "";
    payment_plan_id?: string;
    user_id?: string;
    search?: string;
}

export interface AdminPaymentsQueryResult {
    payments: AdminPayment[];
    pagination: AdminPaymentPagination;
}

export const useGetAdminPayments = ({
    page = 1,
    limit = 20,
    status = "",
    duration = "",
    payment_plan_id = "",
    user_id = "",
    search = "",
}: UseGetAdminPaymentsParams = {}) => {
    const trimmedSearch = search.trim();

    return useQuery<AdminPaymentsQueryResult>({
        queryKey: [
            "admin-payments",
            page,
            limit,
            status,
            duration,
            payment_plan_id,
            user_id,
            trimmedSearch,
        ],
        queryFn: async () => {
            const params: Record<string, string | number> = {
                page,
                limit,
            };
            if (status) params.status = status;
            if (duration) params.duration = duration;
            if (payment_plan_id) params.payment_plan_id = payment_plan_id;
            if (user_id) params.user_id = user_id;
            if (trimmedSearch) params.search = trimmedSearch;

            const response = await httpService.get<AdminPaymentsListApiResponse>(
                URLS.ADMIN_PAYMENTS,
                { params }
            );
            const raw = response.data;
            const payments = Array.isArray(raw?.data) ? raw.data : [];
            const pagination: AdminPaymentPagination = raw?.pagination ?? {
                total: payments.length,
                page,
                per_page: limit,
            };

            return { payments, pagination };
        },
        enabled: typeof window !== "undefined" && !!tokenStorage.getAccess(),
        placeholderData: keepPreviousData,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
    });
};
