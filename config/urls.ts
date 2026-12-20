export const URLS = {
    WAIT_LIST: "/waitlist",
    WAIT_LIST_BULK: "/waitlist/send_message",
    CONTACT: "/contact_message/create",

    FAQ: "/faq",
    FAQ_BY_ID: (id: string) => `/faq/${id}`,

    // Admin Auth
    ADMIN_LOGIN: "/admin/auth/login",
    ADMIN_VALIDATE_OTP: "/admin/auth/validate-otp",
    ADMIN_ME: "/admin/auth/me",
    ADMIN_REFRESH_TOKEN: "/admin/auth/refresh-token",

    // Analytics
    ANALYTICS_ADMIN: "/analytics/admin",
    ANALYTICS_DASHBOARD: "/analytics/dashboard",

    // Affiliates
    AFFILIATE_ALL: "/affiliate/admin/all",
    AFFILIATE_INVITES: "/affiliate/admin/invites",
    AFFILIATE_INVITE: "/affiliate/admin/invite",
    AFFILIATE_BY_ID: (id: string) => `/affiliate/${id}`,
    AFFILIATE_DETAILS: (id: string) => `/affiliate/details/${id}`,

    // Users / Students
    USERS_ALL: "/users/all",
    USER_BY_ID: (id: string) => `/users/${id}`,

    // Questions
    QUESTIONS_CUSTOM: "/questions/custom",
    QUESTIONS_CUSTOM_BY_ID: (id: string | number) => `/questions/custom/${id}`,
    QUESTIONS_UPLOAD_CSV: "/questions/upload-csv",

    // Subjects
    SUBJECTS: "/subjects",

    // Payment Plans (Admin)
    PAYMENT_PLANS: "/admin/payment-plans",
    PAYMENT_PLAN_BY_ID: (id: string) => `/admin/payment-plans/${id}`,

    // Payments (Admin)
    ADMIN_PAYMENTS: "/admin/payments",
};



