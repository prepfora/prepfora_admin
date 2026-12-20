"use client";

import { useEffect, useMemo, useState } from "react";
import moment from "moment";
import {
    ArrowDown2,
    ArrowLeft2,
    ArrowRight2,
    CloseCircle,
    Eye,
    SearchNormal1,
} from "iconsax-reactjs";
import { CustomButton, CustomText } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useGetAdminPayments } from "@/hooks/usePayments";
import { AdminPayment, PaymentStatus } from "@/types/payment";
import { PlanDuration } from "@/types/paymentPlan";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

const STATUS_OPTIONS: { label: string; value: PaymentStatus | "" }[] = [
    { label: "All Statuses", value: "" },
    { label: "Verified", value: "verified" },
    { label: "Pending", value: "pending" },
    { label: "Failed", value: "failed" },
];

const DURATION_OPTIONS: { label: string; value: PlanDuration | "" }[] = [
    { label: "All Durations", value: "" },
    { label: "Monthly", value: "monthly" },
    { label: "Yearly", value: "yearly" },
];

function getUserDisplayName(payment: AdminPayment): string {
    const user = payment.user;
    if (!user) return payment.user_id;
    const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
    return full || user.email;
}

function formatDateTime(dateStr: string | null | undefined): string {
    if (!dateStr) return "—";
    const parsed = moment(dateStr);
    return parsed.isValid() ? parsed.format("MMM Do, YYYY h:mm A") : "—";
}

function formatAmount(amount: number | null | undefined): string {
    if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
    return `₦${Number(amount).toLocaleString()}`;
}

function getStatusBadgeClass(status: PaymentStatus): string {
    switch (status) {
        case "verified":
            return "bg-[#ecfdf5] text-[#059669]";
        case "pending":
            return "bg-[#fefce8] text-[#ca8a04]";
        case "failed":
            return "bg-red-50 text-red-600";
        default:
            return "bg-neutral-100 text-neutral-500";
    }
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

export default function PaymentHistoryPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<PaymentStatus | "">("");
    const [durationFilter, setDurationFilter] = useState<PlanDuration | "">("");
    const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
    const [currentPage, setCurrentPage] = useState(1);

    const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
    const [isDurationDropdownOpen, setIsDurationDropdownOpen] = useState(false);
    const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

    const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setCurrentPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Summary counts
    const { data: totalSummary } = useGetAdminPayments({ page: 1, limit: 1 });
    const { data: verifiedSummary } = useGetAdminPayments({
        page: 1,
        limit: 1,
        status: "verified",
    });
    const { data: pendingSummary } = useGetAdminPayments({
        page: 1,
        limit: 1,
        status: "pending",
    });

    // Main paginated list
    const {
        data: paymentsResponse,
        isLoading: isLoadingPayments,
        isFetching: isFetchingPayments,
        isError: isPaymentsError,
        refetch: refetchPayments,
    } = useGetAdminPayments({
        page: currentPage,
        limit: pageSize,
        status: statusFilter,
        duration: durationFilter,
        search: debouncedSearch,
    });

    const payments = useMemo(() => paymentsResponse?.payments ?? [], [paymentsResponse]);
    const pagination = paymentsResponse?.pagination;
    const totalPaymentsInView = pagination?.total ?? 0;
    const perPage = pagination?.per_page ?? pageSize;
    const totalPages = Math.max(1, Math.ceil(totalPaymentsInView / perPage));

    const summaryCards = useMemo(
        () => [
            {
                title: "Total Payments",
                value:
                    totalSummary?.pagination?.total !== undefined
                        ? totalSummary.pagination.total.toLocaleString()
                        : "—",
            },
            {
                title: "Verified Payments",
                value:
                    verifiedSummary?.pagination?.total !== undefined
                        ? verifiedSummary.pagination.total.toLocaleString()
                        : "—",
            },
            {
                title: "Pending Payments",
                value:
                    pendingSummary?.pagination?.total !== undefined
                        ? pendingSummary.pagination.total.toLocaleString()
                        : "—",
            },
        ],
        [totalSummary, verifiedSummary, pendingSummary]
    );

    const paginationRange = useMemo(
        () => getPaginationRange(currentPage, totalPages),
        [currentPage, totalPages]
    );

    const rangeStart = totalPaymentsInView === 0 ? 0 : (currentPage - 1) * perPage + 1;
    const rangeEnd = Math.min(currentPage * perPage, totalPaymentsInView);

    const handleClearFilters = () => {
        setSearchQuery("");
        setDebouncedSearch("");
        setStatusFilter("");
        setDurationFilter("");
        setPageSize(DEFAULT_PAGE_SIZE);
        setCurrentPage(1);
    };

    const statusLabel =
        STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? "All Statuses";
    const durationLabel =
        DURATION_OPTIONS.find((d) => d.value === durationFilter)?.label ?? "All Durations";

    return (
        <section className="w-full flex flex-col gap-8 pb-12">
            {/* Header */}
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <CustomText
                        type="headline-sm"
                        className="font-medium text-neutral-500 text-2xl lg:text-[26px] tracking-tight"
                    >
                        Payment History
                    </CustomText>
                    <CustomText type="body-sm" className="text-neutral-350 text-xs mt-0.5">
                        View and filter all student subscription payments
                    </CustomText>
                </div>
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

            {/* Payments Table Section */}
            <div className="w-full flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                    <CustomText
                        type="title-lg"
                        className="font-semibold text-neutral-500 text-xl lg:text-[22px]"
                    >
                        Transactions
                    </CustomText>
                    {isFetchingPayments && !isLoadingPayments && (
                        <span className="text-xs text-neutral-350">Updating...</span>
                    )}
                </div>

                {/* Search & Filter Bar */}
                <div className="w-full flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                    {/* Search Input */}
                    <div className="relative w-full max-w-sm">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <SearchNormal1 size={18} className="text-neutral-300" />
                        </span>
                        <input
                            type="text"
                            placeholder="Search by student name or email"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-neutral-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-500 placeholder:text-neutral-300 focus:outline-none focus:border-primary-300 transition-colors"
                        />
                    </div>

                    {/* Filter Dropdowns */}
                    <div className="flex flex-wrap items-center gap-3">
                        <CustomText type="body-sm" className="text-neutral-400 text-sm font-normal">
                            Filter by:
                        </CustomText>

                        {/* Status Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsStatusDropdownOpen(!isStatusDropdownOpen);
                                    setIsDurationDropdownOpen(false);
                                    setIsLimitDropdownOpen(false);
                                }}
                                className="flex items-center gap-3 border border-neutral-300 rounded-xl px-3.5 py-2 text-neutral-500 bg-white hover:border-neutral-400 transition-colors cursor-pointer text-sm"
                            >
                                <span className="font-medium text-xs sm:text-sm">
                                    {statusLabel}
                                </span>
                                <span className="w-5 h-5 rounded-full border border-neutral-400 flex items-center justify-center shrink-0">
                                    <ArrowDown2 size={10} className="text-neutral-500" />
                                </span>
                            </button>

                            {isStatusDropdownOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setIsStatusDropdownOpen(false)}
                                    />
                                    <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-lg border border-neutral-100 py-1.5 z-30 flex flex-col">
                                        {STATUS_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.label}
                                                type="button"
                                                onClick={() => {
                                                    setStatusFilter(opt.value);
                                                    setCurrentPage(1);
                                                    setIsStatusDropdownOpen(false);
                                                }}
                                                className={cn(
                                                    "w-full text-left px-4 py-2 text-xs font-medium transition-colors hover:bg-neutral-50 cursor-pointer",
                                                    statusFilter === opt.value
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

                        {/* Duration Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsDurationDropdownOpen(!isDurationDropdownOpen);
                                    setIsStatusDropdownOpen(false);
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
                                    <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-lg border border-neutral-100 py-1.5 z-30 flex flex-col">
                                        {DURATION_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.label}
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
                                    setIsStatusDropdownOpen(false);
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
                                                {opt} rows
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {(searchQuery ||
                            statusFilter ||
                            durationFilter ||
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

                {/* Table Container */}
                <div className="w-full bg-white rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.02)] border border-neutral-100 mt-2">
                    <div className="overflow-x-auto">
                        <table className="min-w-full border-collapse">
                            <thead>
                                <tr className="bg-primary-100 h-13">
                                    <th className="px-6 py-4 text-left font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Student
                                    </th>
                                    <th className="px-6 py-4 text-left font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Plan
                                    </th>
                                    <th className="px-6 py-4 text-left font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Amount
                                    </th>
                                    <th className="px-6 py-4 text-left font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-4 text-left font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Date
                                    </th>
                                    <th className="px-6 py-4 text-center font-semibold text-xs text-neutral-500 uppercase tracking-wider">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100/60">
                                {isLoadingPayments ? (
                                    Array.from({ length: 6 }).map((_, idx) => (
                                        <tr key={idx} className="h-16">
                                            {Array.from({ length: 6 }).map((__, colIdx) => (
                                                <td key={colIdx} className="px-6 py-4">
                                                    <div className="h-4 bg-neutral-100 rounded animate-pulse w-24" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : isPaymentsError ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-6 py-12 text-center text-neutral-400 text-sm"
                                        >
                                            <div className="flex flex-col items-center gap-3">
                                                <span>Failed to load payment history.</span>
                                                <CustomButton
                                                    variant="primary"
                                                    size="sm"
                                                    onPress={() => refetchPayments()}
                                                    className="px-4"
                                                >
                                                    Retry
                                                </CustomButton>
                                            </div>
                                        </td>
                                    </tr>
                                ) : payments.length > 0 ? (
                                    payments.map((row) => (
                                        <tr
                                            key={row.id}
                                            onClick={() => setSelectedPayment(row)}
                                            className="h-16 hover:bg-neutral-50/70 transition-colors cursor-pointer"
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <CustomText
                                                        type="body-sm"
                                                        className="font-bold text-neutral-500 text-sm"
                                                    >
                                                        {getUserDisplayName(row)}
                                                    </CustomText>
                                                    {row.user?.email && (
                                                        <span className="text-xs text-neutral-350">
                                                            {row.user.email}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <CustomText
                                                        type="body-sm"
                                                        className="text-neutral-500 font-medium text-sm"
                                                    >
                                                        {row.payment_plan?.name ?? "—"}
                                                    </CustomText>
                                                    {row.payment_plan?.duration && (
                                                        <span className="text-[11px] text-neutral-350 capitalize">
                                                            {row.payment_plan.duration}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <CustomText
                                                    type="body-sm"
                                                    className="text-neutral-500 font-semibold text-sm"
                                                >
                                                    {formatAmount(row.payment_plan?.amount)}
                                                </CustomText>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span
                                                    className={cn(
                                                        "px-2.5 py-1 rounded-full text-xs font-semibold capitalize",
                                                        getStatusBadgeClass(row.status)
                                                    )}
                                                >
                                                    {row.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <CustomText
                                                    type="body-sm"
                                                    className="text-neutral-450 text-xs sm:text-sm font-normal"
                                                >
                                                    {formatDateTime(row.created_at)}
                                                </CustomText>
                                            </td>
                                            <td
                                                className="px-6 py-4 whitespace-nowrap text-center"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedPayment(row);
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    aria-label={`View payment ${row.id}`}
                                                    className="w-8 h-8 rounded-full border border-neutral-300 inline-flex items-center justify-center text-neutral-400 hover:text-primary-300 hover:border-primary-300 transition-colors cursor-pointer"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-6 py-12 text-center text-neutral-350 text-sm"
                                        >
                                            No payments found matching your criteria.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination Controls */}
                <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <CustomText type="body-sm" className="text-neutral-350 text-xs">
                        {totalPaymentsInView > 0
                            ? `Showing ${rangeStart}–${rangeEnd} of ${totalPaymentsInView.toLocaleString()} payments`
                            : "Showing 0 payments"}
                    </CustomText>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage <= 1 || isLoadingPayments}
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
                                    disabled={isLoadingPayments}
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
                            disabled={currentPage >= totalPages || isLoadingPayments}
                            aria-label="Next page"
                            className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-400 hover:text-neutral-500 hover:border-neutral-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <ArrowRight2 size={12} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Slide-Over Detail Drawer */}
            {selectedPayment && (
                <>
                    <div
                        className="fixed inset-0 bg-neutral-500/25 backdrop-blur-[2px] z-40 transition-opacity"
                        onClick={() => setSelectedPayment(null)}
                    />
                    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-[480px] bg-white shadow-2xl overflow-y-auto p-6 sm:p-8 flex flex-col justify-between animate-in slide-in-from-right duration-300">
                        <div>
                            <div className="w-full flex items-center justify-between pb-4 border-b border-neutral-100">
                                <CustomText
                                    type="title-lg"
                                    className="font-bold text-neutral-500 text-lg"
                                >
                                    Payment Details
                                </CustomText>
                                <button
                                    type="button"
                                    onClick={() => setSelectedPayment(null)}
                                    aria-label="Close payment details"
                                    className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:text-neutral-500 hover:border-neutral-300 transition-colors cursor-pointer"
                                >
                                    <CloseCircle size={18} />
                                </button>
                            </div>

                            <div className="flex flex-col gap-5 mt-5">
                                {/* Status & Amount Header */}
                                <div className="border border-primary-300 rounded-2xl p-5 bg-white flex items-center justify-between gap-4">
                                    <div>
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-350 text-xs"
                                        >
                                            Amount
                                        </CustomText>
                                        <CustomText
                                            type="headline-sm"
                                            className="font-bold text-neutral-500 text-2xl mt-0.5"
                                        >
                                            {formatAmount(selectedPayment.payment_plan?.amount)}
                                        </CustomText>
                                    </div>
                                    <span
                                        className={cn(
                                            "px-3 py-1 rounded-full text-xs font-semibold capitalize",
                                            getStatusBadgeClass(selectedPayment.status)
                                        )}
                                    >
                                        {selectedPayment.status}
                                    </span>
                                </div>

                                {/* Student Info */}
                                <div className="border border-neutral-100 rounded-xl p-4 bg-white flex flex-col gap-2">
                                    <CustomText
                                        type="body-sm"
                                        className="text-neutral-350 text-xs font-semibold uppercase"
                                    >
                                        Student
                                    </CustomText>
                                    <CustomText
                                        type="body-md-bold"
                                        className="text-neutral-500 font-semibold text-sm"
                                    >
                                        {getUserDisplayName(selectedPayment)}
                                    </CustomText>
                                    {selectedPayment.user?.email && (
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-400 text-xs"
                                        >
                                            {selectedPayment.user.email}
                                        </CustomText>
                                    )}
                                    {selectedPayment.user?.plan_expiry_date && (
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-400 text-xs mt-1"
                                        >
                                            Plan Expires:{" "}
                                            {formatDateTime(selectedPayment.user.plan_expiry_date)}
                                        </CustomText>
                                    )}
                                </div>

                                {/* Plan Info */}
                                <div className="border border-neutral-100 rounded-xl p-4 bg-white flex flex-col gap-2">
                                    <CustomText
                                        type="body-sm"
                                        className="text-neutral-350 text-xs font-semibold uppercase"
                                    >
                                        Payment Plan
                                    </CustomText>
                                    <div className="flex items-center justify-between gap-2">
                                        <CustomText
                                            type="body-md-bold"
                                            className="text-neutral-500 font-semibold text-sm"
                                        >
                                            {selectedPayment.payment_plan?.name ?? "—"}
                                        </CustomText>
                                        {selectedPayment.payment_plan?.duration && (
                                            <span className="px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-400 text-xs font-semibold capitalize">
                                                {selectedPayment.payment_plan.duration}
                                            </span>
                                        )}
                                    </div>
                                    {selectedPayment.payment_plan?.description && (
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-400 text-xs leading-relaxed"
                                        >
                                            {selectedPayment.payment_plan.description}
                                        </CustomText>
                                    )}
                                </div>

                                {/* Timestamps */}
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
                                            className="text-neutral-500 font-medium text-xs"
                                        >
                                            {formatDateTime(selectedPayment.created_at)}
                                        </CustomText>
                                    </div>
                                    <div className="border border-neutral-100 rounded-xl p-3.5 bg-white">
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-350 text-xs mb-1"
                                        >
                                            Updated
                                        </CustomText>
                                        <CustomText
                                            type="body-sm"
                                            className="text-neutral-500 font-medium text-xs"
                                        >
                                            {formatDateTime(selectedPayment.updated_at)}
                                        </CustomText>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </>
            )}
        </section>
    );
}
