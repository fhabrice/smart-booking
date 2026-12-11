import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost' | 'secondary'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

export interface ButtonLinkProps extends Omit<React.ComponentProps<typeof Link>, "className"> {
  className?: string
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
}

function buttonClassName(
  variant: NonNullable<ButtonProps["variant"]>,
  size: NonNullable<ButtonProps["size"]>,
  className?: string
) {
  return cn(
    "inline-flex min-h-11 touch-manipulation items-center justify-center whitespace-normal text-center rounded-full text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 sm:min-h-0 sm:whitespace-nowrap",
    {
      "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 shadow-sm": variant === 'default',
      "border border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800": variant === 'outline',
      "hover:bg-zinc-100 dark:hover:bg-zinc-800": variant === 'ghost',
      "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100": variant === 'secondary',
    },
    {
      "h-10 px-6 py-2": size === 'default',
      "h-8 rounded-full px-4 text-xs": size === 'sm',
      "h-12 rounded-full px-8 text-base": size === 'lg',
      "h-10 w-10 min-w-11 sm:min-w-0": size === 'icon',
    },
    className
  )
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, type = 'button', variant = 'default', size = 'default', ...props }, ref) => (
    <button
      type={type}
      className={buttonClassName(variant, size, className)}
      ref={ref}
      {...props}
    />
  )
)
Button.displayName = "Button"

export function ButtonLink({ className, variant = 'default', size = 'default', ...props }: ButtonLinkProps) {
  return <Link className={buttonClassName(variant, size, className)} {...props} />
}

export { Button }
