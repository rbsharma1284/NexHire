package com.smarthire.security;

import com.smarthire.exception.ForbiddenException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

public final class SecurityUtils {

    private SecurityUtils() {}

    public static Optional<CustomUserDetails> getCurrentUserOptional() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return Optional.empty();
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof CustomUserDetails details) {
            return Optional.of(details);
        }
        return Optional.empty();
    }

    public static CustomUserDetails requireCurrentUser() {
        return getCurrentUserOptional()
                .orElseThrow(() -> new ForbiddenException("Authentication required"));
    }

    public static Long requireCurrentUserId() {
        return requireCurrentUser().getId();
    }
}
