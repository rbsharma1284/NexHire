package com.smarthire.service;

import com.smarthire.dto.AuthDtos;
import com.smarthire.entity.*;
import com.smarthire.entity.enums.NotificationType;
import com.smarthire.entity.enums.Role;
import com.smarthire.exception.BadRequestException;
import com.smarthire.exception.DuplicateResourceException;
import com.smarthire.exception.ResourceNotFoundException;
import com.smarthire.mapper.SmartHireMapper;
import com.smarthire.repository.CompanyRepository;
import com.smarthire.repository.PasswordResetTokenRepository;
import com.smarthire.repository.RecruiterProfileRepository;
import com.smarthire.repository.StudentProfileRepository;
import com.smarthire.repository.UserRepository;
import com.smarthire.security.CustomUserDetails;
import com.smarthire.security.CustomUserDetailsService;
import com.smarthire.security.JwtAuthenticationFilter;
import com.smarthire.security.JwtService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final CompanyRepository companyRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final SmartHireMapper mapper;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int RESET_OTP_EXPIRY_MINUTES = 15;
    private static final int MAX_RESET_ATTEMPTS = 5;

    @Value("${app.jwt.expiration-ms}")
    private long accessExpirationMs;

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshExpirationMs;

    @Value("${app.jwt.cookie-secure:false}")
    private boolean cookieSecure;

    @Value("${app.jwt.cookie-same-site:Lax}")
    private String cookieSameSite;

    @Value("${app.auth.dev-otp-fallback:true}")
    private boolean devOtpFallback;

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req, HttpServletResponse response) {
        if (req.role() == Role.ADMIN) {
            throw new BadRequestException("Public registration is only available for Student and Recruiter accounts.");
        }
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists.");
        }

        User user = userRepository.save(User.builder()
                .fullName(req.fullName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(req.password()))
                .phone(req.phone() != null ? req.phone().trim() : null)
                .role(req.role())
                .active(true)
                .build());

        if (req.role() == Role.STUDENT) {
            studentProfileRepository.save(StudentProfile.builder()
                    .user(user)
                    .headline("Aspiring Software Professional")
                    .openToWork(true)
                    .profileCompletion(25)
                    .build());
            notificationService.createNotification(
                    user,
                    "Welcome to NexHire!",
                    "Complete your profile and upload your resume to unlock personalized skill-matched job recommendations.",
                    NotificationType.SYSTEM,
                    user.getId()
            );
        } else if (req.role() == Role.RECRUITER) {
            Company company = null;
            if (req.companyName() != null && !req.companyName().isBlank()) {
                String companyName = req.companyName().trim();
                String slug = generateUniqueSlug(companyName);
                company = companyRepository.save(Company.builder()
                        .name(companyName)
                        .slug(slug)
                        .industry("Technology")
                        .companySize("11-50")
                        .verified(false)
                        .build());
            }
            recruiterProfileRepository.save(RecruiterProfile.builder()
                    .user(user)
                    .company(company)
                    .designation(req.designation() != null && !req.designation().isBlank() ? req.designation().trim() : "Talent Acquisition Specialist")
                    .verified(true)
                    .build());
            notificationService.createNotification(
                    user,
                    "Welcome to NexHire Recruiter Suite!",
                    "Complete your company profile and publish your first job or internship listing.",
                    NotificationType.SYSTEM,
                    user.getId()
            );
        }

        CustomUserDetails details = new CustomUserDetails(user);
        return issueTokensAndBuildResponse(user, details, response);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req, HttpServletResponse response) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(Locale.ROOT), req.password())
        );
        CustomUserDetails details = (CustomUserDetails) auth.getPrincipal();
        User user = userRepository.findById(details.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return issueTokensAndBuildResponse(user, details, response);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse refresh(HttpServletRequest request, HttpServletResponse response) {
        String refreshToken = null;
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (JwtAuthenticationFilter.REFRESH_COOKIE_NAME.equals(cookie.getName())) {
                    refreshToken = cookie.getValue();
                    break;
                }
            }
        }
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new BadRequestException("No active refresh session found");
        }
        if (!"REFRESH".equals(jwtService.extractTokenType(refreshToken))) {
            throw new BadRequestException("Invalid refresh token");
        }
        String username = jwtService.extractUsername(refreshToken);
        CustomUserDetails details = (CustomUserDetails) userDetailsService.loadUserByUsername(username);
        if (!jwtService.isTokenValid(refreshToken, details)) {
            throw new BadRequestException("Refresh session expired");
        }
        User user = userRepository.findById(details.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return issueTokensAndBuildResponse(user, details, response);
    }

    public void logout(HttpServletResponse response) {
        clearCookie(response, JwtAuthenticationFilter.ACCESS_COOKIE_NAME);
        clearCookie(response, JwtAuthenticationFilter.REFRESH_COOKIE_NAME);
    }

    @Transactional
    public AuthDtos.ForgotPasswordResponse forgotPassword(AuthDtos.ForgotPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("No NexHire account found with this email address"));

        passwordResetTokenRepository.invalidateActiveTokensForUser(user.getId());

        String otpCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        passwordResetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(sha256Hex(otpCode))
                .expiresAt(LocalDateTime.now().plusMinutes(RESET_OTP_EXPIRY_MINUTES))
                .attempts(0)
                .used(false)
                .build());

        boolean sent = emailService.sendPasswordResetOtp(
                user.getEmail(), user.getFullName(), otpCode, RESET_OTP_EXPIRY_MINUTES);

        if (sent) {
            return new AuthDtos.ForgotPasswordResponse(
                    "A 6-digit password reset code has been sent to " + user.getEmail() + ".",
                    true,
                    null,
                    RESET_OTP_EXPIRY_MINUTES
            );
        }
        if (devOtpFallback) {
            return new AuthDtos.ForgotPasswordResponse(
                    "Email delivery (SMTP) is not configured on this server. Use the temporary 6-digit verification code below to reset your password.",
                    false,
                    otpCode,
                    RESET_OTP_EXPIRY_MINUTES
            );
        }
        throw new BadRequestException("Password reset email delivery is unavailable right now.");
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public Map<String, String> resetPassword(AuthDtos.ResetPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("No NexHire account found with this email address"));

        PasswordResetToken token = passwordResetTokenRepository
                .findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> new BadRequestException("No active reset code found. Please request a new verification code."));

        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            token.setUsed(true);
            passwordResetTokenRepository.save(token);
            throw new BadRequestException("Verification code has expired. Please request a new code.");
        }

        if (token.getAttempts() >= MAX_RESET_ATTEMPTS) {
            token.setUsed(true);
            passwordResetTokenRepository.save(token);
            throw new BadRequestException("Too many failed attempts. Please request a new verification code.");
        }

        byte[] expectedHash = token.getTokenHash().getBytes(StandardCharsets.UTF_8);
        byte[] actualHash = sha256Hex(req.code().trim()).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expectedHash, actualHash)) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_RESET_ATTEMPTS) {
                token.setUsed(true);
            }
            passwordResetTokenRepository.save(token);
            throw new BadRequestException("Invalid 6-digit verification code.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);

        token.setUsed(true);
        passwordResetTokenRepository.save(token);

        notificationService.createNotification(
                user,
                "Password Updated",
                "Your NexHire account password was reset successfully.",
                NotificationType.SYSTEM,
                user.getId()
        );

        return Map.of("message", "Password reset successfully. You can now sign in with your new password.");
    }

    private String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserSummaryDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return mapper.toUserSummary(user);
    }

    private AuthDtos.AuthResponse issueTokensAndBuildResponse(
            User user, CustomUserDetails details, HttpServletResponse response
    ) {
        String accessToken = jwtService.generateAccessToken(details);
        String refreshToken = jwtService.generateRefreshToken(details);

        addCookie(response, JwtAuthenticationFilter.ACCESS_COOKIE_NAME, accessToken, accessExpirationMs / 1000);
        addCookie(response, JwtAuthenticationFilter.REFRESH_COOKIE_NAME, refreshToken, refreshExpirationMs / 1000);

        return new AuthDtos.AuthResponse("Bearer", accessToken, mapper.toUserSummary(user));
    }

    private void addCookie(HttpServletResponse response, String name, String value, long maxAgeSeconds) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite(cookieSameSite)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearCookie(HttpServletResponse response, String name) {
        ResponseCookie cookie = ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .maxAge(0)
                .sameSite(cookieSameSite)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String generateUniqueSlug(String name) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("[^\\w\\s-]", "")
                .trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[-\\s]+", "-");
        if (base.isEmpty()) base = "company";
        String candidate = base;
        int i = 1;
        while (companyRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++i);
        }
        return candidate;
    }
}
