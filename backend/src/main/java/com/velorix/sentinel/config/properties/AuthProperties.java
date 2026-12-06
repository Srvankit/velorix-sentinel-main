package com.velorix.sentinel.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Authentication policy properties bound from {@code velorix.auth.*}.
 *
 * @param requireEmailVerification whether password login and capture uploads require
 *                                 confirmed email verification (default: true).
 */
@ConfigurationProperties(prefix = "velorix.auth")
public record AuthProperties(Boolean requireEmailVerification) {

    public AuthProperties {
        requireEmailVerification = requireEmailVerification == null || requireEmailVerification;
    }

    /**
     * Returns whether email verification is strictly enforced before login and uploads.
     */
    public boolean isEmailVerificationRequired() {
        return Boolean.TRUE.equals(requireEmailVerification);
    }
}
