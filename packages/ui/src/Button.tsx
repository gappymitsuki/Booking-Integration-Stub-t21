/**
 * Button Component
 *
 * Shared button component used across Gappy applications.
 * 共有ボタンコンポーネント
 */

import React from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    // Base styles
    let baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

    // Variant styles
    let variantStyles = "";
    switch (variant) {
      case "primary":
        variantStyles =
          "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500";
        break;
      case "secondary":
        variantStyles =
          "bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500";
        break;
      case "outline":
        variantStyles =
          "border-2 border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-gray-500";
        break;
    }

    // Size styles
    let sizeStyles = "";
    switch (size) {
      case "sm":
        sizeStyles = "px-3 py-1.5 text-sm";
        break;
      case "md":
        sizeStyles = "px-4 py-2 text-base";
        break;
      case "lg":
        sizeStyles = "px-6 py-3 text-lg";
        break;
    }

    const combinedClassName = `${baseStyles} ${variantStyles} ${sizeStyles} ${className}`;

    return (
      <button
        ref={ref}
        className={combinedClassName}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            {children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
