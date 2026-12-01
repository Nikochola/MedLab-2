import crypto from "crypto"

import { render } from "@react-email/render"
import { Resend } from "resend"

import { buildInstitutionUrl } from "@/lib/runtimeUrls"
import SetupLinkEmail from "@/emails/SetupLinkEmail"
import VerificationCodeEmail from "@/emails/VerificationCodeEmail"
import { provisionPasswordAuthUser } from "@/server/auth/provision"
import { supabaseAdmin } from "@/server/supabaseAdmin"

const resendApiKey = process.env.RESEND_API_KEY
const notificationFrom =
  process.env.INVITE_FROM_EMAIL ||
  process.env.NEXT_PUBLIC_INVITE_FROM_EMAIL ||
  process.env.NOTIFY_FROM_EMAIL ||
  "hello@medlabinteractive.com"
const replyToEmail = process.env.INSTITUTION_REPLY_TO_EMAIL || "hello@medlabinteractive.com"
const teamWebhookUrl = process.env.MEDLAB_INSTITUTION_REQUEST_WEBHOOK_URL
const teamNotificationEmail =
  process.env.MEDLAB_TEAM_NOTIFICATION_EMAIL ||
  (process.env.MEDLAB_TEAM_EMAILS || "").split(",").map((value) => value.trim()).filter(Boolean)[0] ||
  ""
const calBookingUrl = process.env.NEXT_PUBLIC_CAL_BOOKING_URL || process.env.CAL_BOOKING_URL || "https://www.cal.eu/medlab"

const resend = resendApiKey ? new Resend(resendApiKey) : null

// Resend reports failures in its return value rather than throwing, so check it explicitly.
async function sendOrThrow(payload: Parameters<Resend["emails"]["send"]>[0]) {
  if (!resend) throw new Error("Resend is not configured")
  const { data, error } = await resend.emails.send(payload)
  if (error) throw new Error(error.message || "Email delivery failed")
  return data
}

const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "gmx.com",
  "mail.com",
  "zoho.com"
])

export type InstitutionRequestStatus = "pending" | "approved" | "rejected"
export type InstitutionRequestType =
  | "University"
  | "Medical School"
  | "Hospital"
  | "Residency Program"
  | "Other"
export type InstitutionRequestEventType =
  | "created"
  | "slack_notified"
  | "approved"
  | "rejected"
  | "setup_link_sent"
  | "setup_link_resent"
  | "manual_reply_sent"
  | "verification_code_sent"
  | "auto_reply_sent"

export type InstitutionRequestEventChannel = "system" | "slack" | "email" | "dashboard"

export type InstitutionRequestRow = {
  id: string
  full_name: string
  work_email: string
  institution_name: string
  institution_type: InstitutionRequestType
  estimated_students: number
  wants_meeting: boolean
  message: string | null
  status: InstitutionRequestStatus
  reviewed_at: string | null
  reviewed_by_user_id: string | null
  reviewed_by_email: string | null
  rejection_reason: string | null
  setup_link_sent_at: string | null
  created_at: string
  updated_at: string
}

export type InstitutionRequestEventRow = {
  id: string
  request_id: string
  event_type: InstitutionRequestEventType
  actor_email: string | null
  channel: InstitutionRequestEventChannel
  subject: string | null
  body_excerpt: string | null
  metadata: Record<string, unknown>
  created_at: string
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex")
}

function generateSetupToken() {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomBytes(24).toString("hex")
}

function generateVerificationCode() {
  return String(crypto.randomInt(100000, 1000000))
}

const MAX_VERIFICATION_ATTEMPTS = 5
const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function emailDomain(email: string) {
  return normalizeEmail(email).split("@")[1] || ""
}

export function isPersonalEmailDomain(email: string) {
  return PERSONAL_EMAIL_DOMAINS.has(emailDomain(email))
}

async function detectInstitutionByEmailDomain(email: string) {
  const normalizedEmail = email.trim().toLowerCase()
  const domain = normalizedEmail.split("@")[1]

  if (!domain) {
    return null
  }

  const { data: matchingProfiles, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id,email")
    .ilike("email", `%@${domain}`)
    .limit(25)

  if (profileError) {
    throw new Error(`Failed to inspect email domain: ${profileError.message}`)
  }

  const profileIds = (matchingProfiles || []).map((profile) => profile.id).filter(Boolean)
  if (!profileIds.length) {
    return null
  }

  const { data: memberships, error: membershipError } = await supabaseAdmin
    .from("institution_memberships")
    .select("institution_id")
    .in("user_id", profileIds)
    .eq("status", "ACTIVE")
    .limit(25)

  if (membershipError) {
    throw new Error(`Failed to inspect institution domain memberships: ${membershipError.message}`)
  }

  const institutionIds = Array.from(new Set((memberships || []).map((row) => row.institution_id).filter(Boolean)))
  if (!institutionIds.length) {
    return null
  }

  const { data: institutions, error: institutionError } = await supabaseAdmin
    .from("institutions")
    .select("id,name,slug")
    .in("id", institutionIds)
    .limit(5)

  if (institutionError) {
    throw new Error(`Failed to inspect institution domain matches: ${institutionError.message}`)
  }

  return institutions?.[0] || null
}

async function sendInternalInstitutionRequestNotification(payload: {
  requestId: string
  fullName: string
  workEmail: string
  institutionName: string
  institutionType: string
  estimatedStudents: number
  wantsMeeting: boolean
  message: string | null
}) {
  const dashboardUrl = buildInstitutionUrl("/internal/institution-requests")
  const notificationResults = await Promise.allSettled([
    teamWebhookUrl
      ? fetch(teamWebhookUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            type: "institution_access_request.created",
            request: payload,
            dashboardUrl
          })
        })
      : Promise.resolve(null),
    resend && notificationFrom && teamNotificationEmail
      ? sendOrThrow({
          from: notificationFrom,
          to: teamNotificationEmail,
          subject: `New institution request: ${payload.institutionName.replace(/[\r\n]+/g, " ")}`,
          replyTo: replyToEmail,
          html: `
            <h1>New institution request</h1>
            <p><strong>Institution:</strong> ${escapeHtml(payload.institutionName)}</p>
            <p><strong>Requester:</strong> ${escapeHtml(payload.fullName)}</p>
            <p><strong>Work email:</strong> ${escapeHtml(payload.workEmail)}</p>
            <p><strong>Type:</strong> ${escapeHtml(payload.institutionType)}</p>
            <p><strong>Estimated students:</strong> ${escapeHtml(payload.estimatedStudents)}</p>
            <p><strong>Meeting requested:</strong> ${payload.wantsMeeting ? "Yes" : "No"}</p>
            ${payload.wantsMeeting ? `<p><strong>Scheduling link:</strong> <a href="${calBookingUrl}">${calBookingUrl}</a></p>` : ""}
            <p><strong>Message:</strong> ${escapeHtml(payload.message || "—")}</p>
            <p><strong>Request id:</strong> ${payload.requestId}</p>
            <p><a href="${dashboardUrl}">Review requests</a></p>
          `
        })
      : Promise.resolve(null)
  ])

  return {
    webhookSent: teamWebhookUrl ? notificationResults[0]?.status === "fulfilled" : false,
    backupEmailSent: resend && notificationFrom && teamNotificationEmail ? notificationResults[1]?.status === "fulfilled" : false
  }
}

async function sendSetupLinkEmail(input: {
  email: string
  fullName: string
  institutionName: string
  token: string
}) {
  const setupUrl = buildInstitutionUrl(`/institution/setup/${input.token}`)

  if (!resend || !notificationFrom) {
    return { sent: false, error: "Resend is not configured", setupUrl }
  }

  try {
    const html = render(
      SetupLinkEmail({
        fullName: input.fullName,
        institutionName: input.institutionName,
        setupUrl
      })
    )

    await sendOrThrow({
      from: notificationFrom,
      to: input.email,
      replyTo: replyToEmail,
      subject: `Complete your MedLab administrator setup for ${input.institutionName}`,
      html
    })

    return { sent: true, error: null, setupUrl }
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Failed to send setup link",
      setupUrl
    }
  }
}

async function sendSetupVerificationCodeEmail(input: {
  email: string
  fullName: string
  code: string
  institutionName: string
}) {
  if (!resend || !notificationFrom) {
    return { sent: false, error: "Resend is not configured" }
  }

  try {
    const html = render(
      VerificationCodeEmail({
        fullName: input.fullName,
        institutionName: input.institutionName,
        code: input.code
      })
    )

    await sendOrThrow({
      from: notificationFrom,
      to: input.email,
      replyTo: replyToEmail,
      subject: `Your MedLab verification code for ${input.institutionName}`,
      html
    })

    return { sent: true, error: null }
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Failed to send verification code"
    }
  }
}

async function sendInstitutionRequestReceivedEmail(input: { email: string; fullName: string; institutionName: string; wantsMeeting: boolean }) {
  if (!resend || !notificationFrom) return { sent: false, error: "Resend is not configured" }
  try {
    await sendOrThrow({
      from: notificationFrom,
      to: input.email,
      replyTo: replyToEmail,
      subject: `We received your MedLab request for ${input.institutionName.replace(/[\r\n]+/g, " ")}`,
      html: `
        <p>Hello ${escapeHtml(input.fullName)},</p>
        <p>Thank you for asking about MedLab for ${escapeHtml(input.institutionName)}. A member of our team will reply within one working day.</p>
        ${input.wantsMeeting ? `<p>If you'd like to pick a time now, you can book a call here: <a href="${calBookingUrl}">${calBookingUrl}</a></p>` : ""}
        <p>If you have anything to add, such as the course you have in mind or when your term starts, just reply to this email.</p>
        <p>The MedLab team</p>
      `
    })
    return { sent: true, error: null }
  } catch (error) {
    return { sent: false, error: error instanceof Error ? error.message : "Failed to send confirmation email" }
  }
}

async function sendInstitutionRequestRejectionEmail(input: {
  email: string
  fullName: string
  institutionName: string
  reason?: string | null
}) {
  if (!resend || !notificationFrom) {
    return { sent: false, error: "Resend is not configured" }
  }

  try {
    await sendOrThrow({
      from: notificationFrom,
      to: input.email,
      replyTo: replyToEmail,
      subject: `Update on your MedLab request for ${input.institutionName}`,
      html: `
        <h1>Institution request update</h1>
        <p>Hello ${escapeHtml(input.fullName)},</p>
        <p>Thank you for your interest in MedLab. We are not able to approve this request right now.</p>
        ${input.reason ? `<p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>` : ""}
        <p>If you have additional context to share, reply to this email and our team will follow up.</p>
      `
    })

    return { sent: true, error: null }
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Failed to send rejection email"
    }
  }
}

async function sendInstitutionRequestManualReplyEmail(input: {
  email: string
  subject: string
  body: string
}) {
  if (!resend || !notificationFrom) {
    return { sent: false, error: "Resend is not configured" }
  }

  try {
    await sendOrThrow({
      from: notificationFrom,
      to: input.email,
      replyTo: replyToEmail,
      subject: input.subject,
      html: `<div style="font-family:system-ui,sans-serif;white-space:pre-wrap">${escapeHtml(input.body)}</div>`
    })

    return { sent: true, error: null }
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Failed to send manual reply"
    }
  }
}

function buildBodyExcerpt(body: string | null | undefined) {
  const value = (body || "").trim()
  if (!value) {
    return null
  }

  return value.length > 180 ? `${value.slice(0, 177)}...` : value
}

async function createInstitutionRequestEvent(input: {
  requestId: string
  eventType: InstitutionRequestEventType
  channel: InstitutionRequestEventChannel
  actorEmail?: string | null
  subject?: string | null
  bodyExcerpt?: string | null
  metadata?: Record<string, unknown>
}) {
  const { error } = await supabaseAdmin.from("institution_request_events").insert({
    request_id: input.requestId,
    event_type: input.eventType,
    actor_email: input.actorEmail || null,
    channel: input.channel,
    subject: input.subject || null,
    body_excerpt: input.bodyExcerpt || null,
    metadata: input.metadata || {}
  })

  if (error) {
    throw new Error(`Failed to create institution request event: ${error.message}`)
  }
}

async function issueInstitutionSetupLink(input: {
  request: InstitutionRequestRow
  reviewerEmail: string
  eventType: "setup_link_sent" | "setup_link_resent"
}) {
  const token = generateSetupToken()
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  if (input.eventType === "setup_link_resent") {
    const { error: expireError } = await supabaseAdmin
      .from("institution_setup_links")
      .update({ expires_at: new Date().toISOString() })
      .eq("request_id", input.request.id)
      .is("claimed_at", null)
      .gt("expires_at", new Date().toISOString())

    if (expireError) {
      throw new Error(`Failed to expire previous setup links: ${expireError.message}`)
    }
  }

  const { error: setupError } = await supabaseAdmin.from("institution_setup_links").insert({
    request_id: input.request.id,
    full_name: input.request.full_name,
    work_email: input.request.work_email,
    institution_name: input.request.institution_name,
    institution_type: input.request.institution_type,
    estimated_students: input.request.estimated_students,
    token_hash: tokenHash,
    expires_at: expiresAt
  })

  if (setupError) {
    throw new Error(`Failed to create setup link: ${setupError.message}`)
  }

  const emailResult = await sendSetupLinkEmail({
    email: input.request.work_email,
    fullName: input.request.full_name,
    institutionName: input.request.institution_name,
    token
  })

  await createInstitutionRequestEvent({
    requestId: input.request.id,
    eventType: input.eventType,
    channel: emailResult.sent ? "email" : "system",
    actorEmail: input.reviewerEmail,
    subject: `Setup link for ${input.request.institution_name}`,
    metadata: {
      setupUrl: emailResult.setupUrl,
      emailSent: emailResult.sent,
      emailError: emailResult.error,
      expiresAt
    }
  })

  return {
    expiresAt,
    emailSent: emailResult.sent,
    emailError: emailResult.error,
    setupUrl: emailResult.setupUrl
  }
}

export async function createInstitutionAccessRequest(input: {
  fullName: string
  workEmail: string
  institutionName: string
  institutionType: InstitutionRequestType
  estimatedStudents: number
  wantsMeeting?: boolean
  message?: string | null
}) {
  const fullName = input.fullName.trim()
  const workEmail = normalizeEmail(input.workEmail)
  const institutionName = input.institutionName.trim()
  const institutionType = input.institutionType
  const estimatedStudents = Number(input.estimatedStudents)
  const wantsMeeting = Boolean(input.wantsMeeting)
  const message = input.message?.trim() || null

  if (!fullName || !workEmail || !institutionName || !institutionType || !Number.isFinite(estimatedStudents)) {
    throw new Error("Please complete all required fields.")
  }

  // Personal addresses are allowed only in local development, so the team can test the flow end to end.
  if (isPersonalEmailDomain(workEmail) && process.env.NODE_ENV !== "development") {
    throw new Error("Please use your institutional work email.")
  }

  if (estimatedStudents <= 0) {
    throw new Error("Estimated number of students must be greater than zero.")
  }

  const { data: existingPending, error: existingPendingError } = await supabaseAdmin
    .from("institution_access_requests")
    .select("id")
    .eq("work_email", workEmail)
    .eq("institution_name", institutionName)
    .eq("status", "pending")
    .limit(1)

  if (existingPendingError) {
    throw new Error(`Failed to inspect existing requests: ${existingPendingError.message}`)
  }

  if (existingPending?.length) {
    throw new Error("A pending request already exists for this work email and institution.")
  }

  const { data, error } = await supabaseAdmin
    .from("institution_access_requests")
    .insert({
      full_name: fullName,
      work_email: workEmail,
      institution_name: institutionName,
      institution_type: institutionType,
      estimated_students: estimatedStudents,
      wants_meeting: wantsMeeting,
      message,
      status: "pending"
    })
    .select("*")
    .single()

  if (error || !data) {
    throw new Error(`Failed to create request: ${error?.message || "Unknown error"}`)
  }

  await createInstitutionRequestEvent({
    requestId: data.id,
    eventType: "created",
    channel: "system",
    subject: `Institution request from ${fullName}`,
    bodyExcerpt: buildBodyExcerpt(message),
    metadata: {
      workEmail,
      institutionName,
      institutionType,
      estimatedStudents,
      wantsMeeting
    }
  })

  const notificationResult = await sendInternalInstitutionRequestNotification({
    requestId: data.id,
    fullName,
    workEmail,
    institutionName,
    institutionType,
    estimatedStudents,
    wantsMeeting,
    message
  })

  await createInstitutionRequestEvent({
    requestId: data.id,
    eventType: "slack_notified",
    channel: notificationResult.webhookSent ? "slack" : "system",
    subject: `Internal notification for ${institutionName}`,
    metadata: notificationResult
  })

  const confirmation = await sendInstitutionRequestReceivedEmail({ email: workEmail, fullName, institutionName, wantsMeeting })
  await createInstitutionRequestEvent({
    requestId: data.id,
    eventType: "auto_reply_sent",
    channel: "email",
    subject: `Confirmation to ${workEmail}`,
    metadata: confirmation
  })

  return data as InstitutionRequestRow
}

export async function listInstitutionAccessRequests(status?: InstitutionRequestStatus | "all") {
  let query = supabaseAdmin
    .from("institution_access_requests")
    .select("*")
    .order("created_at", { ascending: false })

  if (status && status !== "all") {
    query = query.eq("status", status)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to list institution access requests: ${error.message}`)
  }

  return (data || []) as InstitutionRequestRow[]
}

export async function listInstitutionRequestEvents(requestIds?: string[]) {
  let query = supabaseAdmin
    .from("institution_request_events")
    .select("*")
    .order("created_at", { ascending: false })

  if (requestIds?.length) {
    query = query.in("request_id", requestIds)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to list institution request events: ${error.message}`)
  }

  return (data || []) as InstitutionRequestEventRow[]
}

export async function approveInstitutionAccessRequest(input: {
  requestId: string
  reviewerUserId: string | null
  reviewerEmail: string
}) {
  const { data: request, error: requestError } = await supabaseAdmin
    .from("institution_access_requests")
    .select("*")
    .eq("id", input.requestId)
    .maybeSingle()

  if (requestError || !request) {
    throw new Error(`Failed to load request: ${requestError?.message || "Not found"}`)
  }
  const reviewedAt = new Date().toISOString()

  const { error: updateError } = await supabaseAdmin
    .from("institution_access_requests")
    .update({
      status: "approved",
      reviewed_at: reviewedAt,
      reviewed_by_user_id: input.reviewerUserId,
      reviewed_by_email: input.reviewerEmail,
      rejection_reason: null,
      setup_link_sent_at: reviewedAt,
      updated_at: reviewedAt
    })
    .eq("id", request.id)

  if (updateError) {
    throw new Error(`Failed to update request status: ${updateError.message}`)
  }

  await createInstitutionRequestEvent({
    requestId: request.id,
    eventType: "approved",
    channel: "dashboard",
    actorEmail: input.reviewerEmail,
    subject: `Approved ${request.institution_name}`
  })

  const emailResult = await issueInstitutionSetupLink({
    request: request as InstitutionRequestRow,
    reviewerEmail: input.reviewerEmail,
    eventType: "setup_link_sent"
  })

  return {
    request: request as InstitutionRequestRow,
    setupUrl: emailResult.setupUrl,
    emailSent: emailResult.emailSent,
    emailError: emailResult.emailError
  }
}

export async function rejectInstitutionAccessRequest(input: {
  requestId: string
  reviewerUserId: string | null
  reviewerEmail: string
  reason?: string | null
}) {
  const { data: request, error: requestError } = await supabaseAdmin
    .from("institution_access_requests")
    .select("*")
    .eq("id", input.requestId)
    .maybeSingle()

  if (requestError || !request) {
    throw new Error(`Failed to load request: ${requestError?.message || "Not found"}`)
  }

  const reviewedAt = new Date().toISOString()
  const rejectionReason = input.reason?.trim() || null

  const { error } = await supabaseAdmin
    .from("institution_access_requests")
    .update({
      status: "rejected",
      reviewed_at: reviewedAt,
      reviewed_by_user_id: input.reviewerUserId,
      reviewed_by_email: input.reviewerEmail,
      rejection_reason: rejectionReason,
      updated_at: reviewedAt
    })
    .eq("id", input.requestId)

  if (error) {
    throw new Error(`Failed to reject request: ${error.message}`)
  }

  await createInstitutionRequestEvent({
    requestId: request.id,
    eventType: "rejected",
    channel: "dashboard",
    actorEmail: input.reviewerEmail,
    subject: `Rejected ${request.institution_name}`,
    bodyExcerpt: buildBodyExcerpt(rejectionReason)
  })

  const emailResult = await sendInstitutionRequestRejectionEmail({
    email: request.work_email,
    fullName: request.full_name,
    institutionName: request.institution_name,
    reason: rejectionReason
  })

  await createInstitutionRequestEvent({
    requestId: request.id,
    eventType: "manual_reply_sent",
    channel: emailResult.sent ? "email" : "system",
    actorEmail: input.reviewerEmail,
    subject: `Rejection email for ${request.institution_name}`,
    bodyExcerpt: buildBodyExcerpt(rejectionReason),
    metadata: {
      emailSent: emailResult.sent,
      emailError: emailResult.error,
      kind: "rejection"
    }
  })

  return emailResult
}

export async function resendInstitutionSetupLink(input: {
  requestId: string
  reviewerEmail: string
}) {
  const { data: request, error: requestError } = await supabaseAdmin
    .from("institution_access_requests")
    .select("*")
    .eq("id", input.requestId)
    .maybeSingle()

  if (requestError || !request) {
    throw new Error(`Failed to load request: ${requestError?.message || "Not found"}`)
  }

  if (request.status !== "approved") {
    throw new Error("Only approved requests can receive a setup-link resend.")
  }

  const sentAt = new Date().toISOString()
  const { error: updateError } = await supabaseAdmin
    .from("institution_access_requests")
    .update({
      setup_link_sent_at: sentAt,
      updated_at: sentAt
    })
    .eq("id", request.id)

  if (updateError) {
    throw new Error(`Failed to update setup link timestamp: ${updateError.message}`)
  }

  return issueInstitutionSetupLink({
    request: request as InstitutionRequestRow,
    reviewerEmail: input.reviewerEmail,
    eventType: "setup_link_resent"
  })
}

export async function sendInstitutionRequestManualReply(input: {
  requestId: string
  reviewerEmail: string
  subject: string
  body: string
}) {
  const subject = input.subject.trim()
  const body = input.body.trim()

  if (!subject || !body) {
    throw new Error("Subject and message are required.")
  }

  const { data: request, error: requestError } = await supabaseAdmin
    .from("institution_access_requests")
    .select("*")
    .eq("id", input.requestId)
    .maybeSingle()

  if (requestError || !request) {
    throw new Error(`Failed to load request: ${requestError?.message || "Not found"}`)
  }

  const emailResult = await sendInstitutionRequestManualReplyEmail({
    email: request.work_email,
    subject,
    body
  })

  await createInstitutionRequestEvent({
    requestId: request.id,
    eventType: "manual_reply_sent",
    channel: emailResult.sent ? "email" : "system",
    actorEmail: input.reviewerEmail,
    subject,
    bodyExcerpt: buildBodyExcerpt(body),
    metadata: {
      emailSent: emailResult.sent,
      emailError: emailResult.error
    }
  })

  return emailResult
}

export async function getInstitutionSetupContextByToken(token: string) {
  const tokenHash = hashToken(token)

  const { data: setupLink, error } = await supabaseAdmin
    .from("institution_setup_links")
    // "*" keeps this working before the verification_attempts migration is applied.
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load setup link: ${error.message}`)
  }

  if (!setupLink) {
    return null
  }

  const isExpired = new Date(setupLink.expires_at).getTime() <= Date.now()
  const existingInstitution = await detectInstitutionByEmailDomain(setupLink.work_email)

  return {
    ...setupLink,
    supportsAttemptLimit: "verification_attempts" in setupLink,
    verification_attempts: Number(setupLink.verification_attempts || 0),
    isExpired,
    existingInstitution
  }
}

export async function sendInstitutionSetupVerificationCode(token: string) {
  const setupLink = await getInstitutionSetupContextByToken(token)

  if (!setupLink || setupLink.isExpired || setupLink.claimed_at) {
    throw new Error("This setup link is invalid or expired.")
  }

  if (
    setupLink.verification_code_sent_at &&
    Date.now() - new Date(setupLink.verification_code_sent_at).getTime() < VERIFICATION_RESEND_COOLDOWN_MS
  ) {
    throw new Error("Please wait a minute before requesting another code.")
  }

  const code = generateVerificationCode()
  const now = new Date().toISOString()
  const { error } = await supabaseAdmin
    .from("institution_setup_links")
    .update({
      verification_code_hash: hashToken(code),
      verification_code_sent_at: now,
      ...(setupLink.supportsAttemptLimit ? { verification_attempts: 0 } : {})
    })
    .eq("id", setupLink.id)

  if (error) {
    throw new Error(`Failed to create verification code: ${error.message}`)
  }

  const emailResult = await sendSetupVerificationCodeEmail({
    email: setupLink.work_email,
    fullName: setupLink.full_name,
    code,
    institutionName: setupLink.institution_name
  })

  if (!emailResult.sent) {
    throw new Error(emailResult.error || "Failed to send verification code.")
  }

  await createInstitutionRequestEvent({
    requestId: setupLink.request_id,
    eventType: "verification_code_sent",
    channel: "email",
    actorEmail: null,
    subject: `Verification code for ${setupLink.institution_name}`,
    metadata: {
      emailSent: emailResult.sent
    }
  })

  return { success: true }
}

export async function validateInstitutionBillingCode(code: string, plan: string) {
  const normalizedCode = code.trim().toUpperCase()
  if (!normalizedCode) {
    return null
  }

  const { data, error } = await supabaseAdmin
    .from("institution_billing_codes")
    .select("code,kind,allowed_plan,waives_card,is_active,expires_at,metadata")
    .eq("code", normalizedCode)
    .eq("is_active", true)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to validate billing code: ${error.message}`)
  }

  if (!data) {
    return null
  }

  if (data.allowed_plan && data.allowed_plan !== plan) {
    return null
  }

  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
    return null
  }

  return data
}

export async function activateInstitutionSetupAccount(input: {
  token: string
  fullName: string
  password: string
  verificationCode: string
}) {
  const setupLink = await getInstitutionSetupContextByToken(input.token)

  if (!setupLink || setupLink.isExpired || setupLink.claimed_at) {
    throw new Error("This setup link is invalid or expired.")
  }

  if (!setupLink.verification_code_sent_at) {
    throw new Error("Please request a verification code first.")
  }

  const codeAgeMs = Date.now() - new Date(setupLink.verification_code_sent_at).getTime()
  if (codeAgeMs > 15 * 60 * 1000) {
    throw new Error("Your verification code has expired. Request a new code and try again.")
  }

  if (setupLink.verification_attempts >= MAX_VERIFICATION_ATTEMPTS) {
    throw new Error("Too many incorrect attempts. Request a new code and try again.")
  }

  const submittedHash = Buffer.from(hashToken(input.verificationCode.trim()), "hex")
  const expectedHash = Buffer.from(String(setupLink.verification_code_hash || ""), "hex")
  const codeMatches = expectedHash.length === submittedHash.length && crypto.timingSafeEqual(submittedHash, expectedHash)

  if (!codeMatches) {
    if (setupLink.supportsAttemptLimit) {
      await supabaseAdmin
        .from("institution_setup_links")
        .update({ verification_attempts: setupLink.verification_attempts + 1 })
        .eq("id", setupLink.id)
    }
    throw new Error("The verification code is incorrect.")
  }

  if (input.password.length < 8) {
    throw new Error("Password must be at least 8 characters.")
  }

  const { userId } = await provisionPasswordAuthUser({
    email: setupLink.work_email,
    password: input.password,
    name: input.fullName.trim() || setupLink.full_name,
    primaryRole: "institution",
    allowExisting: true
  })

  const now = new Date().toISOString()
  const { error } = await supabaseAdmin
    .from("institution_setup_links")
    .update({
      email_verified_at: now,
      claimed_at: now,
      claimed_user_id: userId
    })
    .eq("id", setupLink.id)

  if (error) {
    throw new Error(`Failed to finalize setup link: ${error.message}`)
  }

  return {
    success: true,
    email: setupLink.work_email,
    userId
  }
}

/**
 * Create a direct setup link for an institution — used by platform admins
 * after a Cal.com call, without requiring an access request first.
 */
export async function createDirectSetupLink(input: {
  fullName: string
  workEmail: string
  institutionName: string
  institutionType: InstitutionRequestType
  estimatedStudents: number
  adminEmail: string
}) {
  const token = generateSetupToken()
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await supabaseAdmin.from("institution_setup_links").insert({
    full_name: input.fullName.trim(),
    work_email: normalizeEmail(input.workEmail),
    institution_name: input.institutionName.trim(),
    institution_type: input.institutionType,
    estimated_students: Number(input.estimatedStudents),
    token_hash: tokenHash,
    expires_at: expiresAt,
  })

  if (error) {
    throw new Error(`Failed to create direct setup link: ${error.message}`)
  }

  const emailResult = await sendSetupLinkEmail({
    email: normalizeEmail(input.workEmail),
    fullName: input.fullName.trim(),
    institutionName: input.institutionName.trim(),
    token
  })

  return {
    setupUrl: emailResult.setupUrl,
    expiresAt,
    emailSent: emailResult.sent,
    emailError: emailResult.error,
  }
}

/**
 * List all setup links for the admin dashboard.
 */
export async function listSetupLinks() {
  const { data, error } = await supabaseAdmin
    .from("institution_setup_links")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) {
    throw new Error(`Failed to list setup links: ${error.message}`)
  }

  return data || []
}

/**
 * Send a fresh 7-day setup link in place of an old one (expired or not yet used).
 * The old link stops working. Links from an approved request go through the request flow,
 * so the request's history records the resend.
 */
export async function reissueSetupLink(input: { linkId: string; adminEmail: string }) {
  const { data: link, error } = await supabaseAdmin.from("institution_setup_links").select("*").eq("id", input.linkId).maybeSingle()
  if (error || !link) throw new Error(`Setup link not found${error ? `: ${error.message}` : ""}`)
  if (link.claimed_at) throw new Error("This link was already used, so the school's account exists. Ask them to sign in instead.")

  if (link.request_id) {
    return resendInstitutionSetupLink({ requestId: link.request_id, reviewerEmail: input.adminEmail })
  }

  await supabaseAdmin.from("institution_setup_links").update({ expires_at: new Date().toISOString() }).eq("id", link.id)
  return createDirectSetupLink({
    fullName: link.full_name,
    workEmail: link.work_email,
    institutionName: link.institution_name,
    institutionType: link.institution_type,
    estimatedStudents: Number(link.estimated_students || 0),
    adminEmail: input.adminEmail,
  })
}
