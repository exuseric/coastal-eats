import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/shared/utils/cn"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-38 active:scale-98 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "btn-filled",
        tonal: "btn-filled-tonal",
        outline: "btn-outlined",
        secondary: "btn-filled-tonal", // Mapping secondary to tonal for MD3
        ghost: "btn-text",
        link: "btn-text underline-offset-4 hover:underline px-0 py-0 min-h-0 min-w-0",
        destructive: "btn-danger",
        icon: "btn-icon",
        "icon-filled": "btn-icon-filled",
        "icon-tonal": "btn-icon-filled-tonal",
        "icon-outline": "btn-icon-outlined",
        "icon-danger": "btn-icon-danger",
      },
      size: {
        default: "", // Sizes are largely handled by the btn utilities
        sm: "btn-sm",
        lg: "h-12 px-8 rounded-xl text-lg",
        icon: "size-10 p-0 rounded-full min-w-0 min-h-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
