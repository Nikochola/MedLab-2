"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { buildAuthCallbackUrl, buildInstitutionUrl, buildStudentAppUrl, buildMarketingUrl } from "@/lib/runtimeUrls";

function GoogleIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.20455C17.64 8.56637 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8196H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4"/>
            <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4204 9 14.4204C6.65591 14.4204 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853"/>
            <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z" fill="#FBBC05"/>
            <path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335"/>
        </svg>
    );
}

export default function LoginForm({
    type,
    institutionName,
    institutionLogoUrl,
    onSubdomain,
    institutionBranding,
}: {
    type: "student" | "institution"
    institutionName?: string
    institutionLogoUrl?: string | null
    onSubdomain?: boolean
    institutionBranding?: { name?: string; logoUrl: string | null; primaryColor: string; accentColor: string; hideMedlabBranding: boolean } | null
}) {
    const searchParams = useSearchParams();
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const isStudent = type === "student";
    const primaryColor = institutionBranding?.primaryColor || "#0066FF";
    const next = searchParams.get("next");

    async function handleGoogleSignIn() {
        setIsGoogleLoading(true);
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: buildAuthCallbackUrl(next),
            },
        });
        if (error) {
            toast.error(error.message);
            setIsGoogleLoading(false);
        }
    }

    function resolveDestination(input: {
        next: string | null;
        primaryRole?: string | null;
        memberships?: Array<{ role?: string | null; status?: string | null }>;
    }) {
        // Institution access is resolved by the protected server layout, which
        // has authoritative membership visibility. Client-side RLS may hide
        // memberships during the first post-login request.
        if (!isStudent) {
            if (input.next && input.next.startsWith("/")) {
                return onSubdomain ? input.next : buildInstitutionUrl(input.next);
            }
            return onSubdomain ? "/institution/overview" : buildInstitutionUrl("/institution/overview");
        }

        const activeRoles = new Set(
            (input.memberships || [])
                .filter((membership) => membership.status === "ACTIVE")
                .map((membership) => (membership.role || "").toLowerCase())
        );
        const hasAnyInstitutionMembership = activeRoles.size > 0;
        const hasPortalAccess =
            activeRoles.has("institution_admin") ||
            activeRoles.has("admin") ||
            activeRoles.has("educator") ||
            activeRoles.has("teacher");

        // On a subdomain: use relative paths so the user stays on slug.medlabinteractive.com
        if (onSubdomain) {
            if (input.next && input.next.startsWith("/")) return input.next;
            if (hasPortalAccess) return "/institution/overview";
            if (hasAnyInstitutionMembership) return "/learn";
            if (input.primaryRole === "institution") return "/institution/onboarding";
            return "/learn";
        }

        if (input.next) {
            if (/^https?:\/\//i.test(input.next)) return input.next;
            return hasAnyInstitutionMembership || input.primaryRole === "institution"
                ? buildInstitutionUrl(input.next)
                : buildStudentAppUrl(input.next);
        }

        if (hasPortalAccess) return buildInstitutionUrl("/institution/overview");
        if (hasAnyInstitutionMembership) return buildInstitutionUrl("/learn");
        if (input.primaryRole === "institution") return buildInstitutionUrl("/institution/onboarding");
        return buildStudentAppUrl("/learn");
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsLoading(true);

        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;

        const { data: { user }, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (signInError) {
            toast.error(signInError.message);
            setIsLoading(false);
            return;
        }

        if (user) {
            const [{ data: profile }, { data: memberships }] = await Promise.all([
                supabase.from("profiles").select("primary_role").eq("id", user.id).single(),
                supabase.from("institution_memberships").select("role,status").eq("user_id", user.id)
            ]);

            const destination = resolveDestination({
                next,
                primaryRole: profile?.primary_role,
                memberships: memberships || []
            });
            toast.success("Welcome back!");
            window.location.assign(destination);
        }
    }

    // Social sign-in is off: everyone is invited by email and signs in with email and password.
    const showGoogleOAuth = false && !onSubdomain;

    return (
        <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: institutionBranding?.accentColor || "#F8F7F2" }}>
            <div className="w-full max-w-[400px]">
                {/* Logo */}
                <div className="flex justify-center mb-10">
                    {institutionBranding?.logoUrl ? <img src={institutionBranding.logoUrl} alt={institutionBranding.name || institutionName || "Institution"} className="max-h-12 max-w-[220px] object-contain" /> : institutionBranding?.name ? <span className="text-2xl font-semibold tracking-[-.04em] text-[#0e0f12]">{institutionBranding.name}</span> : institutionLogoUrl ? (
                        <div className="flex items-center gap-4">
                            <img src={institutionLogoUrl} alt={institutionName || "Institution"} className="max-w-[140px] object-contain" style={{ height: 44 }} />
                            <span className="h-8 w-px bg-[#E8E6DF]" aria-hidden="true" />
                            <Image src="/images/logo_black.svg" alt="MedLab" width={100} height={20} priority />
                        </div>
                    ) : <Image src="/images/logo_black.svg" alt="MedLab" width={110} height={22} priority />}
                </div>

                {/* Heading */}
                <div className="text-center mb-8">
                    {institutionName ? (
                        <>
                            <p className="text-[13px] font-medium mb-2" style={{ color: "#9B9A94" }}>
                                MedLab portal
                            </p>
                            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "#0E0F12" }}>
                                {institutionName}
                            </h1>
                            <p className="mt-2 text-sm" style={{ color: "#6B6A65" }}>
                                Sign in to continue.
                            </p>
                        </>
                    ) : (
                        <>
                            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "#0E0F12" }}>
                                {isStudent ? "Student Login" : "Institution Login"}
                            </h1>
                            <p className="mt-2 text-sm" style={{ color: "#6B6A65" }}>
                                {isStudent
                                    ? "Sign in to continue your learning journey."
                                    : "Administrators, educators, and institution students."}
                            </p>
                        </>
                    )}
                </div>

                {/* Google OAuth — hidden on subdomain portals */}
                {showGoogleOAuth && (
                    <>
                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={isGoogleLoading || isLoading}
                            className="w-full h-12 rounded-[9px] text-sm font-medium flex items-center justify-center gap-3 transition-all disabled:opacity-50 mb-4"
                            style={{
                                backgroundColor: "white",
                                border: "1.5px solid #E8E6DF",
                                color: "#0E0F12",
                            }}
                        >
                            {isGoogleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                            Continue with Google
                        </button>

                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex-1 h-px" style={{ backgroundColor: "#E8E6DF" }} />
                            <span className="text-xs font-medium" style={{ color: "#9B9A94" }}>or</span>
                            <div className="flex-1 h-px" style={{ backgroundColor: "#E8E6DF" }} />
                        </div>
                    </>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="block text-xs font-medium" style={{ color: "#6B6A65" }}>
                            Email
                        </label>
                        <div>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                required
                                className="h-12 w-full rounded-[9px] px-4 text-sm font-medium outline-none transition-colors"
                                style={{
                                    backgroundColor: "white",
                                    border: "1.5px solid #E8E6DF",
                                    color: "#0E0F12",
                                }}
                                onFocus={(e) => e.currentTarget.style.borderColor = primaryColor}
                                onBlur={(e) => e.currentTarget.style.borderColor = "#E8E6DF"}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password" className="block text-xs font-medium" style={{ color: "#6B6A65" }}>
                            Password
                        </label>
                        <div>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="••••••••"
                                required
                                className="h-12 w-full rounded-[9px] px-4 text-sm font-medium outline-none transition-colors"
                                style={{
                                    backgroundColor: "white",
                                    border: "1.5px solid #E8E6DF",
                                    color: "#0E0F12",
                                }}
                                onFocus={(e) => e.currentTarget.style.borderColor = primaryColor}
                                onBlur={(e) => e.currentTarget.style.borderColor = "#E8E6DF"}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-12 rounded-[9px] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                        style={{
                            backgroundColor: primaryColor,
                            border: `1.5px solid color-mix(in srgb, ${primaryColor} 72%, black)`,
                            boxShadow: `0 3px 0 color-mix(in srgb, ${primaryColor} 72%, black)`,
                        }}
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            "Sign In"
                        )}
                    </button>

                    {isStudent ? (
                        <p className="text-center text-sm" style={{ color: "#6B6A65" }}>
                            New to MedLab?{" "}
                            <a href="/join" className="font-medium hover:underline" style={{ color: "#0066FF" }}>
                                Join your class with a code
                            </a>
                        </p>
                    ) : !onSubdomain ? (
                        <div className="space-y-1.5 text-center">
                            <p className="text-sm" style={{ color: "#6B6A65" }}>
                                Need a new institution workspace?{" "}
                                <a href={buildMarketingUrl("/institutions?requestAccess=1")} className="font-medium hover:underline" style={{ color: "#0066FF" }}>
                                    Request access
                                </a>
                            </p>
                            <p className="text-xs" style={{ color: "#9B9A94" }}>
                                Administrators receive a setup link after review. Educators and students log in after being invited.
                            </p>
                        </div>
                    ) : null}
                </form>
            </div>
        </div>
    );
}
