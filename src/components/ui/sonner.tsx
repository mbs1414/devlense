"use client"

import { cn } from "@/lib/utils"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import "./sonner.css"

const Toaster = ({ className, ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      className={cn("devlens-toaster", className)}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      closeButton
      {...props}
    />
  )
}

export { Toaster }
