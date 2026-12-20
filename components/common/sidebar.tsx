"use client"
import { useState } from "react";
import {
    Book,
    Card,
    ChartSquare,
    CloseCircle,
    Element4,
    Like,
    People,
    Profile2User,
    ReceiptText,
    Sms,
} from "iconsax-reactjs";

import { Logo } from "../icons";
import { CustomText } from "../ui";
import { usePathname, useRouter } from "next/navigation";

import { AdminUser } from "@/types/auth";
import { clearSession } from "@/config/httpService";
import { LogOut } from "lucide-react";

interface SidebarProps {
    admin?: AdminUser | null;
}

export default function Sidebar({ admin }: SidebarProps) {

    const pathname = usePathname();
    const { push } = useRouter();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const handleLogout = () => {
        setIsLogoutModalOpen(false);
        clearSession();
        push("/");
    };

    const sidebar_link = [
        {
            name: "Dashboard",
            link: "/dashboard/home",
            icon: Element4,
            disable: false
        },
        {
            name: "Question Library",
            link: "/dashboard/question",
            icon: Element4,
            disable: false
        },
        {
            name: "Students",
            link: "/dashboard/student",
            icon: Book,
            disable: false
        },
        {
            name: "FAQ",
            link: "/dashboard/faq",
            icon: Like,
            disable: false
        },
        {
            name: "Analytics",
            link: "/dashboard/analytics",
            icon: ChartSquare,
            disable: false
        },
        {
            name: "Waitlist",
            link: "/dashboard/waitlist",
            icon: Profile2User,
            disable: false
        },
        {
            name: "Affiliates",
            link: "/dashboard/affiliate",
            icon: People,
            disable: false
        },
        {
            name: "Payment Plans",
            link: "/dashboard/payment-plans",
            icon: Card,
            disable: false
        },
        {
            name: "Payment History",
            link: "/dashboard/payments",
            icon: ReceiptText,
            disable: false
        },
        {
            name: "Contact",
            link: "/dashboard/contact",
            icon: Sms,
            disable: false
        },

        // {
        //     name: "Terms",
        //     link: "/dashboard/terms",
        //     icon: Book,
        //     disable: true
        // },
        // {
        //     name: "Privacy Policy",
        //     link: "/dashboard/policy",
        //     icon: ShieldSecurity,
        //     disable: true
        // },
    ];

    const adminName = admin?.name || "Admin";
    const adminRole = admin?.role?.name || "Administrator";
    const initials = adminName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "A";

    return (
        <div className=" w-fit h-screen ">
            <div className=" w-[263px] h-screen bg-primary-300 py-10 items-start flex flex-col px-6 ">
                <div className=" ">
                    <Logo color="white" width={150} />
                </div>
                <div className=" w-full flex-col flex pt-10 gap-2 ">
                    {sidebar_link?.map((item, index) => {
                        const isActive =
                            pathname === item?.link ||
                            (item?.link !== "/dashboard/home" &&
                                pathname.startsWith(item?.link));
                        return (
                            <button
                                key={index}
                                disabled={item?.disable}
                                onClick={() => push(item.link)}
                                className={` ${isActive ? " bg-[#0B1739] shadow-sm font-semibold " : " hover:bg-white/10 "} cursor-pointer px-3 gap-4 flex items-center text-white w-full h-[50px] rounded-xl transition-all `}
                            >
                                <item.icon size={24} />
                                <CustomText type="body-lg">
                                    {item?.name}
                                </CustomText>
                            </button>
                        );
                    })}
                </div>

                <div className=" p-4 w-full rounded-2xl bg-primary-350 flex items-center justify-between gap-3 mt-auto text-white ">
                    <div className="flex items-center gap-3 overflow-hidden">
                        {admin?.profile_picture ? (
                            <img
                                src={admin.profile_picture}
                                alt={adminName}
                                className="border border-white rounded-full w-10 h-10 object-cover shrink-0"
                            />
                        ) : (
                            <div className="border border-white rounded-full w-10 h-10 bg-white/20 flex items-center justify-center font-bold text-white shrink-0 text-sm">
                                {initials}
                            </div>
                        )}
                        <div className="truncate">
                            <CustomText type="body-lg" className="truncate font-medium">
                                {adminName}
                            </CustomText>
                            <CustomText type="body-sm" className="text-white/70 text-xs truncate">
                                {adminRole}
                            </CustomText>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsLogoutModalOpen(true)}
                        title="Log out"
                        aria-label="Log out"
                        className="text-white/70 hover:text-white transition p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                    >
                        <LogOut size={18} />
                    </button>
                </div>
            </div>

            {/* Logout Confirmation Modal */}
            {isLogoutModalOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-neutral-500/25 backdrop-blur-[2px] z-40 transition-opacity"
                        onClick={() => setIsLogoutModalOpen(false)}
                    />
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-200">
                            <div className="w-full flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                                    <LogOut size={22} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsLogoutModalOpen(false)}
                                    aria-label="Close modal"
                                    className="w-7 h-7 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:text-neutral-500 transition-colors cursor-pointer"
                                >
                                    <CloseCircle size={18} />
                                </button>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <CustomText
                                    type="headline-sm"
                                    className="font-bold text-neutral-500 text-xl"
                                >
                                    Log Out
                                </CustomText>
                                <CustomText
                                    type="body-sm"
                                    className="text-neutral-400 text-sm leading-relaxed"
                                >
                                    Are you sure you want to log out of your admin account? You will need to sign in again to access the dashboard.
                                </CustomText>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsLogoutModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-neutral-200 text-neutral-500 text-sm font-medium hover:bg-neutral-50 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                                >
                                    Log Out
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

