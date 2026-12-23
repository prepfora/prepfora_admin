"use client";


import { useMemo, useState } from "react";
import moment from "moment";
import { FormikProvider, useFormik } from "formik";
import * as Yup from "yup";
import { Checkbox, Switch } from "@heroui/react";
import {
    Add,
    ArrowDown2,
    ArrowLeft2,
    ArrowRight2,
    CloseCircle,
    Edit2,
    Eye,
    TickCircle,
    Trash,
} from "iconsax-reactjs";
import { CustomButton, CustomText, FormikField } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
    useCreatePaymentPlan,
    useDeletePaymentPlan,
    useGetPaymentPlanById,
    useGetPaymentPlans,
    useUpdatePaymentPlan,
} from "@/hooks/usePaymentPlans";
import {
    CreatePaymentPlanPayload,
    PaymentPlan,
    PlanDuration,
} from "@/types/paymentPlan";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

const DURATION_OPTIONS: { label: string; value: PlanDuration }[] = [
    { label: "Monthly", value: "monthly" },
    { label: "Yearly", value: "yearly" },
];

interface PaymentPlanFormValues {
    name: string;
    description: string;
    duration: PlanDuration;
    amount: string;
    benefits: string[];
    is_active: boolean;
}

const initialFormValues: PaymentPlanFormValues = {
    name: "",
    description: "",
    duration: "monthly",
    amount: "",
    benefits: [""],
    is_active: true,
};

const paymentPlanValidationSchema = Yup.object({
    name: Yup.string()
        .trim()
        .min(1, "Plan name is required")
        .max(255, "Plan name must be 255 characters or less")
        .required("Plan name is required"),
    description: Yup.string()
        .trim()
        .min(1, "Description is required")
        .required("Description is required"),
    duration: Yup.string()
        .oneOf(["monthly", "yearly"], "Select a valid duration")
        .required("Duration is required"),
    amount: Yup.number()
        .typeError("Amount must be a number")
        .min(0, "Amount cannot be negative")
        .required("Amount is required"),
    benefits: Yup.array().of(Yup.string()),
    is_active: Yup.boolean(),
});

function formatAmount(amount: number | null | undefined): string {
    if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
    return `₦${Number(amount).toLocaleString()}`;
}

function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return "—";
    const parsed = moment(dateStr);
    return parsed.isValid() ? parsed.format("MMM Do, YYYY") : "—";
}

function getPaginationRange(currentPage: number, totalPages: number): (number | "ellipsis")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | "ellipsis")[] = [1];
    if (currentPage > 3) pages.push("ellipsis");

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (currentPage < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
}

export default function PaymentPlansPage() {
    // Server-side filters matching GET /admin/payment-plans
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const [durationFilter, setDurationFilter] = useState<PlanDuration | "">("");
    const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
    const [currentPage, setCurrentPage] = useState(1);

    // Dropdowns
    const [isDurationDropdownOpen, setIsDurationDropdownOpen] = useState(false);
    const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

    // Modals & Drawer
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<PaymentPlan | null>(null);
    const [deletingPlan, setDeletingPlan] = useState<PaymentPlan | null>(null);
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const [togglingPlanId, setTogglingPlanId] = useState<string | null>(null);

    const isActiveParam =
        statusFilter === "all" ? null : statusFilter === "active";

    // Summary counts
    const { data: totalSummary } = useGetPaymentPlans({
        page: 1,
        limit: 1,
        is_active: null,
    });
    const { data: activeSummary } = useGetPaymentPlans({
        page: 1,
        limit: 1,
        is_active: true,
    });
    const { data: inactiveSummary } = useGetPaymentPlans({
        page: 1,
        limit: 1,
        is_active: false,
    });

    // Main paginated query
    const {
        data: plansResponse,
        isLoading: isLoadingPlans,
        isFetching: isFetchingPlans,
        isError: isPlansError,
        refetch: refetchPlans,
    } = useGetPaymentPlans({
        page: currentPage,
        limit: pageSize,
        duration: durationFilter,
        is_active: isActiveParam,
    });

    // Detail drawer query (GET /payment-plans/{id})
    const {
        data: planDetail,
        isLoading: isLoadingDetail,
        isError: isDetailError,
        refetch: refetchDetail,
    } = useGetPaymentPlanById(selectedPlanId);

    const createPlanMutation = useCreatePaymentPlan();
    const updatePlanMutation = useUpdatePaymentPlan();
    const deletePlanMutation = useDeletePaymentPlan();

    const isSavingPlan = createPlanMutation.isPending || updatePlanMutation.isPending;

    const plans = useMemo(() => plansResponse?.plans ?? [], [plansResponse]);
    const pagination = plansResponse?.pagination;
    const totalPlansInView = pagination?.total ?? 0;
    const perPage = pagination?.per_page ?? pageSize;
    const totalPages = Math.max(1, Math.ceil(totalPlansInView / perPage));

    const summaryCards = useMemo(() => {
        const totalCount = totalSummary?.pagination?.total;
        const activeCount = activeSummary?.pagination?.total;
        const inactiveCount = inactiveSummary?.pagination?.total;

        return [
            {
                title: "Total Payment Plans",
                value: totalCount !== undefined ? totalCount.toLocaleString() : "—",
            },
            {
                title: "Active Plans",
                value: activeCount !== undefined ? activeCount.toLocaleString() : "—",
            },
            {
                title: "Inactive Plans",
                value: inactiveCount !== undefined ? inactiveCount.toLocaleString() : "—",
            },
        ];
    }, [totalSummary, activeSummary, inactiveSummary]);

    const paginationRange = useMemo(
        () => getPaginationRange(currentPage, totalPages),
        [currentPage, totalPages]
    );

    const rangeStart = totalPlansInView === 0 ? 0 : (currentPage - 1) * perPage + 1;
    const rangeEnd = Math.min(currentPage * perPage, totalPlansInView);

    const formik = useFormik<PaymentPlanFormValues>({
        initialValues: initialFormValues,
        validationSchema: paymentPlanValidationSchema,
        onSubmit: async (values, helpers) => {
            const cleanedBenefits = values.benefits
                .map((b) => b.trim())
                .filter((b) => b.length > 0);

            const payload: CreatePaymentPlanPayload = {
                name: values.name.trim(),
                description: values.description.trim(),
                duration: values.duration,
                amount: Number(values.amount),
                benefits: cleanedBenefits,
                is_active: values.is_active,
            };

            try {
                if (editingPlan) {
                    await updatePlanMutation.mutateAsync({
                        id: editingPlan.id,
                        payload,
                    });
                } else {
                    await createPlanMutation.mutateAsync(payload);
                }
                helpers.resetForm({ values: initialFormValues });
                setEditingPlan(null);
                setIsFormModalOpen(false);
            } catch {
                // Error toast handled by mutation onError
            }
        },
    });

    const openCreateModal = () => {
        setEditingPlan(null);
        formik.resetForm({
            values: {
                ...initialFormValues,
                duration: durationFilter || "monthly",
            },
        });
        setIsFormModalOpen(true);
    };

    const openEditModal = (plan: PaymentPlan) => {
        setEditingPlan(plan);
        formik.resetForm({
            values: {
                name: plan.name,
                description: plan.description,
                duration: plan.duration,
                amount: plan.amount !== undefined && plan.amount !== null ? String(plan.amount) : "",
                benefits: plan.benefits.length > 0 ? [...plan.benefits] : [""],
                is_active: plan.is_active,
            },
        });
        setIsFormModalOpen(true);
    };

    const handleCloseFormModal = () => {
        if (isSavingPlan) return;
        setIsFormModalOpen(false);
        setEditingPlan(null);
    };

    const handleToggleActive = async (plan: PaymentPlan) => {
        setTogglingPlanId(plan.id);
        try {
            await updatePlanMutation.mutateAsync({
                id: plan.id,
                payload: { is_active: !plan.is_active },
            });
        } catch {
            // Error toast handled by mutation onError
        } finally {
            setTogglingPlanId(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingPlan) return;
        const deletedId = deletingPlan.id;
        try {
            await deletePlanMutation.mutateAsync(deletedId);
            setDeletingPlan(null);
            if (selectedPlanId === deletedId) {
                setSelectedPlanId(null);
            }
        } catch {
            // Error toast handled by mutation onError
        }
    };

    const handleAddBenefitField = () => {
        formik.setFieldValue("benefits", [...formik.values.benefits, ""]);
    };

    const handleUpdateBenefitField = (index: number, value: string) => {
        const next = [...formik.values.benefits];
        next[index] = value;
        formik.setFieldValue("benefits", next);
    };

    const handleRemoveBenefitField = (index: number) => {
        const next = formik.values.benefits.filter((_, idx) => idx !== index);
        formik.setFieldValue("benefits", next.length > 0 ? next : [""]);
    };

    const handleClearFilters = () => {
        setStatusFilter("all");
        setDurationFilter("");
        setPageSize(DEFAULT_PAGE_SIZE);
        setCurrentPage(1);
    };

    const durationLabel =
        durationFilter === "monthly"
            ? "Monthly"
            : durationFilter === "yearly"
                ? "Yearly"
                : "All Durations";

    return (
        <section className="w-full flex flex-col gap-8 pb-12">
            {/* Header */}
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <CustomText
                        type="headline-sm"
                        className="font-medium text-neutral-500 text-2xl lg:text-[26px] tracking-tight"
                    >
                        Payment Plans
                    </CustomText>
                    <CustomText type="body-sm" className="text-neutral-350 text-xs mt-0.5">
                        Create and manage monthly and yearly subscription plans
                    </CustomText>
                </div>

                <CustomButton
                    variant="primary"
                    size="sm"
                    onPress={openCreateModal}
                    startContent={<Add size={18} />}
                    className="px-5 self-start sm:self-center"
                >
                    Create Plan
                </CustomButton>
            </div>

            {/* Summary Cards */}
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
                {summaryCards.map((card, index) => (
                    <div
                        key={index}
                        className="bg-white rounded-2xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between min-h-[120px]"
                    >
                        <CustomText
                            type="body-sm"
                            className="text-neutral-350 text-xs font-normal"
                        >
                            {card.title}
                        </CustomText>
                        <CustomText
                            type="headline-lg"
                            className="font-semibold text-neutral-500 text-[32px] leading-tight my-2 tracking-tight"
                        >
                            {card.value}
                        </CustomText>
                    </div>
                ))}
            </div>

            {/* Plans List Section */}
            <div className="w-full flex flex-col gap-4">
                {/* Filter Bar */}
                <div className="w-full flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                    {/* All / Active / Inactive Toggle Tabs */}
                    <div className="inline-flex items-center bg-white border border-neutral-200 rounded-xl p-1 w-fit">
                        <button
                            type="button"
                            onClick={() => {
                                setStatusFilter("all");
                                setCurrentPage(1);
                            }}
                            className={cn(
                                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                                statusFilter === "all"
                                    ? "bg-primary-300 text-white"
                                    : "text-neutral-400 hover:text-neutral-500"
                            )}
                        >
                            All Plans
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setStatusFilter("active");
                                setCurrentPage(1);
                            }}
                            className={cn(
                                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                                statusFilter === "active"
                                    ? "bg-primary-300 text-white"
                                    : "text-neutral-400 hover:text-neutral-500"
                            )}
                        >
                            Active
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setStatusFilter("inactive");
                                setCurrentPage(1);
                            }}
                            className={cn(
                                "px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                                statusFilter === "inactive"
                                    ? "bg-primary-300 text-white"
                                    : "text-neutral-400 hover:text-neutral-500"
                            )}
                        >
                            Inactive
                        </button>
                    </div>

                    {/* Duration & Per Page Dropdowns */}
                    <div className="flex flex-wrap items-center gap-3">
                        {isFetchingPlans && !isLoadingPlans && (
                            <span className="text-xs text-neutral-350">Updating...</span>
                        )}

                        <CustomText type="body-sm" className="text-neutral-400 text-sm font-normal">
                            Filter by:
                        </CustomText>

                        {/* Duration Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsDurationDropdownOpen(!isDurationDropdownOpen);
                                    setIsLimitDropdownOpen(false);
                                }}
                                className="flex items-center gap-3 border border-neutral-300 rounded-xl px-3.5 py-2 text-neutral-500 bg-white hover:border-neutral-400 transition-colors cursor-pointer text-sm"
                            >
                                <span className="font-medium text-xs sm:text-sm">
                                    {durationLabel}
                                </span>
                                <span className="w-5 h-5 rounded-full border border-neutral-400 flex items-center justify-center shrink-0">
                                    <ArrowDown2 size={10} className="text-neutral-500" />
                                </span>
                            </button>

                            {isDurationDropdownOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setIsDurationDropdownOpen(false)}
                                    />
                                    <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-lg border border-neutral-100 py-1.5 z-30 flex flex-col">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDurationFilter("");
                                                setCurrentPage(1);
                                                setIsDurationDropdownOpen(false);
                                            }}
                                            className={cn(
                                                "w-full text-left px-4 py-2 text-xs font-medium transition-colors hover:bg-neutral-50 cursor-pointer",
                                                durationFilter === ""
                                                    ? "text-primary-300 font-semibold"
                                                    : "text-neutral-500"
                                            )}
                                        >
                                            All Durations
                                        </button>
                                        {DURATION_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => {
                                                    setDurationFilter(opt.value);
                                                    setCurrentPage(1);
                                                    setIsDurationDropdownOpen(false);
                                                }}
                                                className={cn(
                                                    "w-full text-left px-4 py-2 text-xs font-medium transition-colors hover:bg-neutral-50 cursor-pointer",
                                                    durationFilter === opt.value
                                                        ? "text-primary-300 font-semibold"
                                                        : "text-neutral-500"
                                                )}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Limit Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsLimitDropdownOpen(!isLimitDropdownOpen);
                                    setIsDurationDropdownOpen(false);
                                }}
                                className="flex items-center gap-3 border border-neutral-300 rounded-xl px-3.5 py-2 text-neutral-500 bg-white hover:border-neutral-400 transition-colors cursor-pointer text-sm"
                            >
                                <span className="font-medium text-xs sm:text-sm">
                                    {pageSize} / page
                                </span>
                                <span className="w-5 h-5 rounded-full border border-neutral-400 flex items-center justify-center shrink-0">
                                    <ArrowDown2 size={10} className="text-neutral-500" />
                                </span>
                            </button>

                            {isLimitDropdownOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setIsLimitDropdownOpen(false)}
                                    />
                                    <div className="absolute right-0 mt-2 w-28 bg-white rounded-xl shadow-lg border border-neutral-100 py-1.5 z-30 flex flex-col">
                                        {PAGE_SIZE_OPTIONS.map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => {
                                                    setPageSize(opt);
                                                    setCurrentPage(1);
                                                    setIsLimitDropdownOpen(false);
                                                }}
                                                className={cn(
                                                    "w-full text-left px-4 py-2 text-xs font-medium transition-colors hover:bg-neutral-50 cursor-pointer",
                                                    pageSize === opt
                                                        ? "text-primary-300 font-semibold"
                                                        : "text-neutral-500"
                                                )}
                                            >
                                                {opt} plans
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {(durationFilter ||
                            statusFilter !== "all" ||
                            pageSize !== DEFAULT_PAGE_SIZE) && (
                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                    className="text-primary-300 font-semibold text-xs sm:text-sm hover:underline cursor-pointer ml-1"
                                >
                                    Clear Filters
                                </button>
                            )}
                    </div>
                </div>

                {/* Plans Grid */}
                {isLoadingPlans ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="bg-white rounded-2xl p-6 border border-neutral-100 flex flex-col gap-4 animate-pulse min-h-[260px]"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="h-5 bg-neutral-100 rounded w-32" />
                                    <div className="h-5 bg-neutral-100 rounded-full w-16" />
                                </div>
                                <div className="h-12 bg-neutral-100 rounded w-full" />
                                <div className="space-y-2 mt-2">
                                    <div className="h-4 bg-neutral-100 rounded w-3/4" />
                                    <div className="h-4 bg-neutral-100 rounded w-2/3" />
                                    <div className="h-4 bg-neutral-100 rounded w-1/2" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isPlansError ? (
                    <div className="bg-white rounded-2xl p-12 border border-neutral-100 flex flex-col items-center justify-center text-center gap-3 mt-2">
                        <CustomText type="body-sm" className="text-neutral-400 text-sm">
                            Failed to load payment plans.
                        </CustomText>
                        <CustomButton
                            variant="primary"
                            size="sm"
                            onPress={() => refetchPlans()}
                            className="px-5"
                        >
                            Retry
                        </CustomButton>
                    </div>
                ) : plans.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                        {plans.map((plan) => (
                            <div
                                key={plan.id}
                                onClick={() => setSelectedPlanId(plan.id)}
                                className="bg-white rounded-2xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)] border border-neutral-100 hover:border-primary-200 transition-all flex flex-col justify-between gap-5 cursor-pointer"
                            >
                                <div className="flex flex-col gap-3">
                                    {/* Top Badges Row */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <CustomText
                                                type="title-lg"
                                                className="font-bold text-neutral-500 text-lg truncate"
                                            >
                                                {plan.name}
                                            </CustomText>
                                            <CustomText
                                                type="title-md"
                                                className="font-semibold text-primary-300 text-base mt-0.5"
                                            >
                                                {formatAmount(plan.amount)}
                                                <span className="text-xs font-normal text-neutral-350">
                                                    /{plan.duration === "yearly" ? "yr" : "mo"}
                                                </span>
                                            </CustomText>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-400 text-[11px] font-semibold capitalize">
                                                {plan.duration}
                                            </span>
                                            <span
                                                className={cn(
                                                    "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                                                    plan.is_active
                                                        ? "bg-[#ecfdf5] text-[#059669]"
                                                        : "bg-neutral-100 text-neutral-400"
                                                )}
                                            >
                                                {plan.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <CustomText
                                        type="body-sm"
                                        className="text-neutral-400 text-xs sm:text-sm line-clamp-3 leading-relaxed"
                                    >
                                        {plan.description}
                                    </CustomText>

                                    {/* Benefits List */}
                                    <div className="pt-2 border-t border-neutral-100">
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-350 text-[11px] font-semibold uppercase tracking-wide mb-2"
                                        >
                                            Benefits ({plan.benefits.length})
                                        </CustomText>
                                        {plan.benefits.length > 0 ? (
                                            <ul className="space-y-1.5">
                                                {plan.benefits.slice(0, 4).map((benefit, bIdx) => (
                                                    <li
                                                        key={bIdx}
                                                        className="flex items-start gap-2 text-xs text-neutral-500"
                                                    >
                                                        <TickCircle
                                                            size={15}
                                                            variant="Bold"
                                                            className="text-primary-300 shrink-0 mt-0.5"
                                                        />
                                                        <span className="line-clamp-1">{benefit}</span>
                                                    </li>
                                                ))}
                                                {plan.benefits.length > 4 && (
                                                    <li className="text-[11px] text-primary-300 font-medium pl-5">
                                                        +{plan.benefits.length - 4} more benefits
                                                    </li>
                                                )}
                                            </ul>
                                        ) : (
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-350 text-xs"
                                            >
                                                No benefits listed
                                            </CustomText>
                                        )}
                                    </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div
                                    className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-2"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="flex items-center gap-2">
                                        <Switch
                                            size="sm"
                                            isSelected={plan.is_active}
                                            isDisabled={togglingPlanId === plan.id}
                                            onChange={() => handleToggleActive(plan)}
                                            aria-label={`Toggle ${plan.name} active status`}
                                        >
                                            <Switch.Control>
                                                <Switch.Thumb />
                                            </Switch.Control>
                                        </Switch>
                                        <span className="text-xs text-neutral-400">
                                            {togglingPlanId === plan.id
                                                ? "Saving..."
                                                : plan.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            title="View plan details"
                                            aria-label={`View ${plan.name}`}
                                            onClick={() => setSelectedPlanId(plan.id)}
                                            className="w-8 h-8 rounded-full border border-neutral-200 inline-flex items-center justify-center text-neutral-400 hover:text-primary-300 hover:border-primary-300 transition-colors cursor-pointer"
                                        >
                                            <Eye size={15} />
                                        </button>
                                        <button
                                            type="button"
                                            title="Edit plan"
                                            aria-label={`Edit ${plan.name}`}
                                            onClick={() => openEditModal(plan)}
                                            className="w-8 h-8 rounded-full border border-neutral-200 inline-flex items-center justify-center text-neutral-400 hover:text-primary-300 hover:border-primary-300 transition-colors cursor-pointer"
                                        >
                                            <Edit2 size={15} />
                                        </button>
                                        <button
                                            type="button"
                                            title="Delete plan"
                                            aria-label={`Delete ${plan.name}`}
                                            onClick={() => setDeletingPlan(plan)}
                                            className="w-8 h-8 rounded-full border border-neutral-200 inline-flex items-center justify-center text-neutral-400 hover:text-red-600 hover:border-red-300 transition-colors cursor-pointer"
                                        >
                                            <Trash size={15} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl p-12 border border-neutral-100 flex flex-col items-center justify-center text-center gap-3 mt-2">
                        <CustomText type="body-sm" className="text-neutral-350 text-sm">
                            {statusFilter === "all"
                                ? "No payment plans found."
                                : `No ${statusFilter} payment plans found.`}
                        </CustomText>
                        <CustomButton
                            variant="primary"
                            size="sm"
                            onPress={openCreateModal}
                            startContent={<Add size={16} />}
                            className="px-5"
                        >
                            Create Payment Plan
                        </CustomButton>
                    </div>
                )}

                {/* Pagination Controls */}
                <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <CustomText type="body-sm" className="text-neutral-350 text-xs">
                        {totalPlansInView > 0
                            ? `Showing ${rangeStart}–${rangeEnd} of ${totalPlansInView.toLocaleString()} plans`
                            : "Showing 0 plans"}
                    </CustomText>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage <= 1 || isLoadingPlans}
                            aria-label="Previous page"
                            className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-400 hover:text-neutral-500 hover:border-neutral-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <ArrowLeft2 size={12} />
                        </button>

                        {paginationRange.map((item, idx) =>
                            item === "ellipsis" ? (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="text-neutral-300 text-xs px-1"
                                >
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setCurrentPage(item)}
                                    disabled={isLoadingPlans}
                                    className={cn(
                                        "min-w-7 h-7 px-1.5 rounded-md flex items-center justify-center text-xs transition-colors cursor-pointer",
                                        currentPage === item
                                            ? "bg-primary-300 text-white font-semibold"
                                            : "text-neutral-400 hover:text-neutral-500 font-medium"
                                    )}
                                >
                                    {item}
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage >= totalPages || isLoadingPlans}
                            aria-label="Next page"
                            className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-400 hover:text-neutral-500 hover:border-neutral-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <ArrowRight2 size={12} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ======================================================== */}
            {/* SLIDE-OVER DRAWER: PLAN DETAILS (GET /payment-plans/{id})*/}
            {/* ======================================================== */}
            {selectedPlanId && (
                <>
                    <div
                        className="fixed inset-0 bg-neutral-500/25 backdrop-blur-[2px] z-40 transition-opacity"
                        onClick={() => setSelectedPlanId(null)}
                    />
                    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-[500px] bg-white shadow-2xl overflow-y-auto p-6 sm:p-8 flex flex-col justify-between animate-in slide-in-from-right duration-300">
                        <div>
                            <div className="w-full flex justify-end pb-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedPlanId(null)}
                                    aria-label="Close plan details"
                                    className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:text-neutral-500 hover:border-neutral-300 transition-colors cursor-pointer"
                                >
                                    <CloseCircle size={18} />
                                </button>
                            </div>

                            {isLoadingDetail ? (
                                <div className="flex flex-col gap-4 mt-2 animate-pulse">
                                    <div className="h-20 rounded-2xl bg-neutral-100" />
                                    <div className="h-24 rounded-xl bg-neutral-100" />
                                    <div className="h-40 rounded-xl bg-neutral-100" />
                                </div>
                            ) : isDetailError || !planDetail ? (
                                <div className="py-16 flex flex-col items-center text-center gap-3">
                                    <CustomText type="body-sm" className="text-neutral-400 text-sm">
                                        Unable to load payment plan details.
                                    </CustomText>
                                    <CustomButton
                                        variant="primary"
                                        size="sm"
                                        onPress={() => refetchDetail()}
                                        className="px-5"
                                    >
                                        Retry
                                    </CustomButton>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-5 mt-1">
                                    {/* Header Box */}
                                    <div className="border border-primary-300 rounded-2xl p-5 bg-white flex items-start justify-between gap-3">
                                        <div className="flex flex-col gap-1">
                                            <CustomText
                                                type="headline-sm"
                                                className="font-bold text-neutral-500 text-xl"
                                            >
                                                {planDetail.name}
                                            </CustomText>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-400 text-xs font-semibold capitalize">
                                                    {planDetail.duration}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "px-2.5 py-0.5 rounded-full text-xs font-semibold",
                                                        planDetail.is_active
                                                            ? "bg-[#ecfdf5] text-[#059669]"
                                                            : "bg-neutral-100 text-neutral-400"
                                                    )}
                                                >
                                                    {planDetail.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </div>
                                        </div>
                                        <CustomText
                                            type="title-lg"
                                            className="font-bold text-primary-300 text-lg shrink-0"
                                        >
                                            {formatAmount(planDetail.amount)}
                                        </CustomText>
                                    </div>

                                    {/* Description */}
                                    <div className="border border-neutral-100 rounded-xl p-4 bg-white">
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-350 text-xs font-semibold uppercase mb-1.5"
                                        >
                                            Description
                                        </CustomText>
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-500 text-sm leading-relaxed whitespace-pre-wrap"
                                        >
                                            {planDetail.description}
                                        </CustomText>
                                    </div>

                                    {/* Benefits */}
                                    <div className="border border-neutral-100 rounded-xl p-4 bg-white">
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-350 text-xs font-semibold uppercase mb-2.5"
                                        >
                                            Benefits ({planDetail.benefits.length})
                                        </CustomText>
                                        {planDetail.benefits.length > 0 ? (
                                            <ul className="space-y-2">
                                                {planDetail.benefits.map((benefit, idx) => (
                                                    <li
                                                        key={idx}
                                                        className="flex items-start gap-2.5 text-sm text-neutral-500"
                                                    >
                                                        <TickCircle
                                                            size={16}
                                                            variant="Bold"
                                                            className="text-primary-300 shrink-0 mt-0.5"
                                                        />
                                                        <span>{benefit}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-350 text-xs"
                                            >
                                                No benefits listed for this plan.
                                            </CustomText>
                                        )}
                                    </div>

                                    {/* Metadata */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="border border-neutral-100 rounded-xl p-3.5 bg-white">
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-350 text-xs mb-1"
                                            >
                                                Created
                                            </CustomText>
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-500 font-medium text-xs sm:text-sm"
                                            >
                                                {formatDate(planDetail.created_at)}
                                            </CustomText>
                                        </div>
                                        <div className="border border-neutral-100 rounded-xl p-3.5 bg-white">
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-350 text-xs mb-1"
                                            >
                                                Last Updated
                                            </CustomText>
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-500 font-medium text-xs sm:text-sm"
                                            >
                                                {formatDate(planDetail.updated_at)}
                                            </CustomText>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {planDetail && !isLoadingDetail && (
                            <div className="mt-8 pt-4 border-t border-neutral-100 flex items-center justify-end gap-3">
                                <CustomButton
                                    type="button"
                                    variant="primary-outline"
                                    size="sm"
                                    startContent={<Edit2 size={15} />}
                                    onPress={() => {
                                        setSelectedPlanId(null);
                                        openEditModal(planDetail);
                                    }}
                                    className="px-4"
                                >
                                    Edit Plan
                                </CustomButton>
                                <CustomButton
                                    type="button"
                                    variant="error"
                                    size="sm"
                                    startContent={<Trash size={15} />}
                                    onPress={() => setDeletingPlan(planDetail)}
                                    className="px-4"
                                >
                                    Delete
                                </CustomButton>
                            </div>
                        )}
                    </aside>
                </>
            )}

            {/* ======================================================== */}
            {/* MODAL: CREATE / EDIT PAYMENT PLAN                        */}
            {/* ======================================================== */}
            {isFormModalOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-neutral-500/25 backdrop-blur-[2px] z-40 transition-opacity"
                        onClick={handleCloseFormModal}
                    />
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-200">
                            <div className="w-full flex items-start justify-between">
                                <div className="flex flex-col">
                                    <span className="text-secondary-350 text-xs font-semibold">
                                        Payment Plans
                                    </span>
                                    <CustomText
                                        type="headline-sm"
                                        className="font-bold text-neutral-500 text-xl mt-1"
                                    >
                                        {editingPlan
                                            ? "Edit Payment Plan"
                                            : "Create Payment Plan"}
                                    </CustomText>
                                </div>
                                <button
                                    type="button"
                                    disabled={isSavingPlan}
                                    onClick={handleCloseFormModal}
                                    aria-label="Close plan modal"
                                    className="w-7 h-7 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:text-neutral-500 transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    <CloseCircle size={18} />
                                </button>
                            </div>

                            <FormikProvider value={formik}>
                                <form
                                    onSubmit={formik.handleSubmit}
                                    className="flex flex-col gap-4"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <FormikField
                                            name="name"
                                            label="Plan Name *"
                                            placeholder="e.g. Pro Monthly"
                                        />
                                        <FormikField
                                            name="amount"
                                            label="Amount (₦) *"
                                            type="number"
                                            placeholder="e.g. 2500"
                                        />
                                        <FormikField
                                            name="duration"
                                            label="Billing Duration *"
                                            as="select"
                                            placeholder="Select duration"
                                            options={DURATION_OPTIONS}
                                        />
                                    </div>

                                    <FormikField
                                        name="description"
                                        label="Description *"
                                        as="textarea"
                                        placeholder="Describe what this plan offers..."
                                    />

                                    {/* Dynamic Benefits List */}
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center justify-between">
                                            <CustomText
                                                type="body-sm"
                                                className="text-sm font-medium text-black"
                                            >
                                                Benefits
                                            </CustomText>
                                            <button
                                                type="button"
                                                onClick={handleAddBenefitField}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-300 hover:underline cursor-pointer"
                                            >
                                                <Add size={14} />
                                                <span>Add Benefit</span>
                                            </button>
                                        </div>

                                        <div className="flex flex-col gap-2.5">
                                            {formik.values.benefits.map((benefit, idx) => (
                                                <div
                                                    key={idx}
                                                    className="flex items-center gap-2"
                                                >
                                                    <input
                                                        type="text"
                                                        value={benefit}
                                                        onChange={(e) =>
                                                            handleUpdateBenefitField(
                                                                idx,
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder={`Benefit #${idx + 1} (e.g. Unlimited mock exams)`}
                                                        className="flex-1 bg-white border border-neutral-150 rounded-[8px] px-3.5 h-[45px] text-sm text-black placeholder:text-neutral-150 focus:outline-none focus:border-primary-300 transition-colors"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveBenefitField(idx)}
                                                        aria-label={`Remove benefit ${idx + 1}`}
                                                        className="w-9 h-9 rounded-lg border border-neutral-200 inline-flex items-center justify-center text-neutral-400 hover:text-red-600 hover:border-red-300 transition-colors shrink-0 cursor-pointer"
                                                    >
                                                        <Trash size={15} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Active Toggle */}
                                    <Checkbox
                                        isSelected={formik.values.is_active}
                                        onChange={(selected) =>
                                            formik.setFieldValue("is_active", selected)
                                        }
                                    >
                                        <Checkbox.Control>
                                            <Checkbox.Indicator />
                                        </Checkbox.Control>
                                        <Checkbox.Content>
                                            <CustomText
                                                type="body-sm"
                                                className="text-neutral-500 text-xs font-medium"
                                            >
                                                Active plan (visible to students)
                                            </CustomText>
                                        </Checkbox.Content>
                                    </Checkbox>

                                    <div className="flex items-center justify-end gap-3 pt-2">
                                        <CustomButton
                                            type="button"
                                            variant="primary-outline"
                                            size="sm"
                                            disabled={isSavingPlan}
                                            onPress={handleCloseFormModal}
                                            className="px-5"
                                        >
                                            Cancel
                                        </CustomButton>
                                        <CustomButton
                                            type="submit"
                                            variant="primary"
                                            size="sm"
                                            loading={isSavingPlan}
                                            className="px-6"
                                        >
                                            {editingPlan ? "Save Changes" : "Create Plan"}
                                        </CustomButton>
                                    </div>
                                </form>
                            </FormikProvider>
                        </div>
                    </div>
                </>
            )}

            {/* ======================================================== */}
            {/* MODAL: DELETE CONFIRMATION (DELETE /payment-plans/{id})  */}
            {/* ======================================================== */}
            {deletingPlan && (
                <>
                    <div
                        className="fixed inset-0 bg-neutral-500/25 backdrop-blur-[2px] z-40 transition-opacity"
                        onClick={() => {
                            if (!deletePlanMutation.isPending) setDeletingPlan(null);
                        }}
                    />
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-200">
                            <div className="w-full flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                                    <Trash size={22} />
                                </div>
                                <button
                                    type="button"
                                    disabled={deletePlanMutation.isPending}
                                    onClick={() => setDeletingPlan(null)}
                                    aria-label="Close delete modal"
                                    className="w-7 h-7 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:text-neutral-500 transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    <CloseCircle size={18} />
                                </button>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <CustomText
                                    type="headline-sm"
                                    className="font-bold text-neutral-500 text-xl"
                                >
                                    Delete Payment Plan
                                </CustomText>
                                <CustomText
                                    type="body-sm"
                                    className="text-neutral-400 text-sm leading-relaxed"
                                >
                                    Are you sure you want to delete{" "}
                                    <span className="font-semibold text-neutral-500">
                                        {deletingPlan.name}
                                    </span>
                                    ? This action cannot be undone.
                                </CustomText>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-1">
                                <CustomButton
                                    type="button"
                                    variant="primary-outline"
                                    size="sm"
                                    disabled={deletePlanMutation.isPending}
                                    onPress={() => setDeletingPlan(null)}
                                    className="px-5"
                                >
                                    Cancel
                                </CustomButton>
                                <CustomButton
                                    type="button"
                                    variant="error"
                                    size="sm"
                                    loading={deletePlanMutation.isPending}
                                    onPress={handleConfirmDelete}
                                    className="px-6"
                                >
                                    Delete Plan
                                </CustomButton>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
