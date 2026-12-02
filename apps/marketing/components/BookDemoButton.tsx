"use client"

// "Book a demo" everywhere on the site: opens the demo request form instead of a booking link.
// With openFromQuery, it also opens when the page URL has ?bookDemo=1 (used by links from the app).

import { Suspense } from "react"
import { RequestAccessDialog } from "@/app/components/RequestAccessDialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function BookDemoButton({
  label = "Book a demo",
  variant = "default",
  size = "default",
  className,
  openFromQuery = false,
}: {
  label?: string
  variant?: "default" | "outline" | "white"
  size?: "default" | "sm" | "lg"
  className?: string
  openFromQuery?: boolean
}) {
  const classes = cn(buttonVariants({ variant, size }), className)
  return (
    <Suspense fallback={<span className={classes}>{label}</span>}>
      <RequestAccessDialog intent="demo" triggerLabel={label} triggerClassName={classes} openFromQuery={openFromQuery} queryKey="bookDemo" />
    </Suspense>
  )
}
