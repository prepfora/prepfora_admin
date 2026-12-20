"use client";

import { handleApiError } from "@/config/handleApiError";
import httpService, { tokenStorage } from "@/config/httpService";
import { showSuccess } from "@/config/toast";
import { URLS } from "@/config/urls";
import {
    CreatePaymentPlanPayload,
    PaymentPlan,
    PaymentPlanApiResponse,
    PaymentPlanPagination,
    PaymentPlansListApiResponse,
    PlanDuration,
    UpdatePaymentPlanPayload,
} from "@/types/paymentPlan";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

export interface UseGetPaymentPlansParams {
    page?: number;
    limit?: number;
    duration?: PlanDuration | "";
    is_active?: boolean | null;
}

export interface PaymentPlansQueryResult {
    plans: PaymentPlan[];
    pagination: PaymentPlanPagination;
}

export const useGetPaymentPlans = ({
    page = 1,
    limit = 20,
    duration = "",
    is_active = null,
}: UseGetPaymentPlansParams = {}) => {
    return useQuery<PaymentPlansQueryResult>({
        queryKey: ["payment-plans", page, limit, duration, is_active],
        queryFn: async () => {
            const params: Record<string, string | number | boolean> = {
                page,
                limit,
            };
            if (duration) params.duration = duration;
            if (typeof is_active === "boolean") params.is_active = is_active;

            const response = await httpService.get<PaymentPlansListApiResponse>(
                URLS.PAYMENT_PLANS,
                { params }
            );
            const raw = response.data;
            const plans = Array.isArray(raw?.data) ? raw.data : [];
            const pagination: PaymentPlanPagination = raw?.pagination ?? {
                total: plans.length,
                page,
                per_page: limit,
            };

            return { plans, pagination };
        },
        enabled: typeof window !== "undefined" && !!tokenStorage.getAccess(),
        placeholderData: keepPreviousData,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
    });
};

export const useGetPaymentPlanById = (id: string | null) => {
    return useQuery<PaymentPlan | null>({
        queryKey: ["payment-plan-detail", id],
        queryFn: async () => {
            if (!id) return null;
            const response = await httpService.get<PaymentPlanApiResponse>(
                URLS.PAYMENT_PLAN_BY_ID(id)
            );
            return response.data?.data ?? null;
        },
        enabled: typeof window !== "undefined" && !!tokenStorage.getAccess() && !!id,
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
    });
};

export const useCreatePaymentPlan = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: CreatePaymentPlanPayload) => {
            const response = await httpService.post<PaymentPlanApiResponse>(
                URLS.PAYMENT_PLANS,
                payload
            );
            return response.data;
        },
        onError: (error: AxiosError) => {
            handleApiError(error as AxiosError<{ message?: string; detail?: string }>);
        },
        onSuccess: (res) => {
            showSuccess(res?.message || "Payment plan created successfully!");
            queryClient.invalidateQueries({ queryKey: ["payment-plans"] });
        },
    });
};

export const useUpdatePaymentPlan = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            id,
            payload,
        }: {
            id: string;
            payload: UpdatePaymentPlanPayload;
        }) => {
            const response = await httpService.put<PaymentPlanApiResponse>(
                URLS.PAYMENT_PLAN_BY_ID(id),
                payload
            );
            return response.data;
        },
        onError: (error: AxiosError) => {
            handleApiError(error as AxiosError<{ message?: string; detail?: string }>);
        },
        onSuccess: (res, variables) => {
            showSuccess(res?.message || "Payment plan updated successfully!");
            queryClient.invalidateQueries({ queryKey: ["payment-plans"] });
            queryClient.invalidateQueries({ queryKey: ["payment-plan-detail", variables.id] });
        },
    });
};

export const useDeletePaymentPlan = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await httpService.delete<PaymentPlanApiResponse>(
                URLS.PAYMENT_PLAN_BY_ID(id)
            );
            return response.data;
        },
        onError: (error: AxiosError) => {
            handleApiError(error as AxiosError<{ message?: string; detail?: string }>);
        },
        onSuccess: (res, id) => {
            showSuccess(res?.message || "Payment plan deleted successfully!");
            queryClient.invalidateQueries({ queryKey: ["payment-plans"] });
            queryClient.removeQueries({ queryKey: ["payment-plan-detail", id] });
        },
    });
};
