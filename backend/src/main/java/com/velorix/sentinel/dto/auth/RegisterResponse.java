package com.velorix.sentinel.dto.auth;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Response payload for account registration when public beta configuration alters
 * post-registration navigation requirements.
 *
 * @param emailVerificationRequired whether the user must confirm their email address
 *                                  before signing in and uploading captures
 */
@Schema(name = "RegisterResponse", description = "Post-registration policy metadata")
public record RegisterResponse(
        @Schema(description = "Whether email verification is required before login")
        boolean emailVerificationRequired) {
}
