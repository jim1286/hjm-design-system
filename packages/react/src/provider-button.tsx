"use client";

import {
  authProviderButtonRecipe,
  resolveAuthProviderSurface,
  validateAuthProviderButtonDescriptor,
  type AuthProviderButtonDescriptor,
} from "@hjmds/design-contracts/components/provider-button";
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { classNames } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type AuthProviderButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "disabled" | "style"
> &
  Readonly<{
    descriptor: AuthProviderButtonDescriptor;
    /**
     * The provider's own mark, supplied by the product: brand assets have
     * per-provider redistribution terms, so the design system never bundles them.
     */
    logo: ReactNode;
    className?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const AuthProviderButton = forwardRef<HTMLButtonElement, AuthProviderButtonProps>(
  function AuthProviderButton({ descriptor, logo, className, layoutStyle, ...props }, forwardedRef) {
    validateAuthProviderButtonDescriptor(descriptor);
    const theme = useOptionalHjmTheme();
    // The theme only picks between the provider's own variants; it never mixes
    // HJM palette values into a brand fill.
    const surface = resolveAuthProviderSurface(
      descriptor.provider,
      theme?.environment.theme === "dark" ? "dark" : "light",
    );
    const size = descriptor.size ?? "medium";
    const busy = descriptor.busy === true;
    return (
      <button
        {...props}
        ref={forwardedRef}
        type={props.type ?? "button"}
        data-provider={descriptor.provider}
        data-size={size}
        data-busy={busy || undefined}
        aria-busy={busy || undefined}
        aria-label={descriptor.label}
        disabled={descriptor.disabled === true || busy}
        className={classNames("hjm-auth-provider-button", className)}
        style={{ ...layoutStyle,
          "--hjm-provider-background": surface.background,
          "--hjm-provider-content": surface.content,
          "--hjm-provider-border": surface.border ?? "transparent",
          "--hjm-provider-border-width": `${surface.border === null ? 0 : authProviderButtonRecipe.borderWidth}px`,
          "--hjm-provider-min-height": `${authProviderButtonRecipe.sizes[size].minHeight}px`,
          "--hjm-provider-radius": `${authProviderButtonRecipe.radius}px`,
          "--hjm-provider-gap": `${authProviderButtonRecipe.gap}px`,
          "--hjm-provider-padding": `${authProviderButtonRecipe.paddingHorizontal}px`,
          "--hjm-provider-logo-size": `${authProviderButtonRecipe.logoSize}px`,
          "--hjm-provider-focus-offset": `${authProviderButtonRecipe.focusOutlineOffset}px`,
        } as CSSProperties}
      >
        <span aria-hidden="true" className="hjm-auth-provider-button__logo">{logo}</span>
        {/* Retain the label's layout width while showing only the centered spinner. */}
        <span className="hjm-auth-provider-button__label">{descriptor.label}</span>
        {busy ? <span aria-hidden="true" className="hjm-auth-provider-button__loading-indicator"><span className="hjm-auth-provider-button__spinner" /></span> : null}
      </button>
    );
  },
);
