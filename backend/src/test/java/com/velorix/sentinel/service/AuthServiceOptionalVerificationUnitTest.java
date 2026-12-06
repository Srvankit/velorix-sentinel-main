package com.velorix.sentinel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.velorix.sentinel.config.properties.AppProperties;
import com.velorix.sentinel.config.properties.AuthProperties;
import com.velorix.sentinel.config.properties.BetaProperties;
import com.velorix.sentinel.dto.auth.AuthResponse;
import com.velorix.sentinel.dto.auth.LoginRequest;
import com.velorix.sentinel.dto.auth.RegisterRequest;
import com.velorix.sentinel.dto.auth.UserResponse;
import com.velorix.sentinel.entity.User;
import com.velorix.sentinel.entity.enums.Role;
import com.velorix.sentinel.entity.enums.TokenPurpose;
import com.velorix.sentinel.exception.ForbiddenException;
import com.velorix.sentinel.mapper.UserMapper;
import com.velorix.sentinel.repository.ActivityLogRepository;
import com.velorix.sentinel.repository.OAuthExchangeCodeRepository;
import com.velorix.sentinel.repository.RefreshTokenRepository;
import com.velorix.sentinel.repository.UploadedFileRepository;
import com.velorix.sentinel.repository.UserRepository;
import com.velorix.sentinel.repository.VerificationTokenRepository;
import com.velorix.sentinel.security.CurrentUserProvider;
import com.velorix.sentinel.security.JwtTokenProvider;
import com.velorix.sentinel.service.impl.AuthServiceImpl;
import com.velorix.sentinel.storage.FileStorageService;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

@DisplayName("Optional Email Verification Unit Tests")
class AuthServiceOptionalVerificationUnitTest {

    private UserRepository userRepository;
    private UserMapper userMapper;
    private PasswordEncoder passwordEncoder;
    private JwtTokenProvider tokenProvider;
    private AuthenticationManager authenticationManager;
    private RefreshTokenService refreshTokenService;
    private VerificationTokenService verificationTokenService;
    private VerificationTokenRepository verificationTokenRepository;
    private OAuthExchangeCodeRepository oauthExchangeCodeRepository;
    private ActivityLogService activityLogService;
    private EmailService emailService;
    private AppProperties appProperties;
    private CurrentUserProvider currentUserProvider;
    private UploadedFileRepository uploadedFileRepository;
    private FileStorageService fileStorageService;
    private RefreshTokenRepository refreshTokenRepository;
    private ActivityLogRepository activityLogRepository;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        userMapper = mock(UserMapper.class);
        passwordEncoder = mock(PasswordEncoder.class);
        tokenProvider = mock(JwtTokenProvider.class);
        authenticationManager = mock(AuthenticationManager.class);
        refreshTokenService = mock(RefreshTokenService.class);
        verificationTokenService = mock(VerificationTokenService.class);
        verificationTokenRepository = mock(VerificationTokenRepository.class);
        oauthExchangeCodeRepository = mock(OAuthExchangeCodeRepository.class);
        activityLogService = mock(ActivityLogService.class);
        emailService = mock(EmailService.class);
        appProperties = mock(AppProperties.class);
        currentUserProvider = mock(CurrentUserProvider.class);
        uploadedFileRepository = mock(UploadedFileRepository.class);
        fileStorageService = mock(FileStorageService.class);
        refreshTokenRepository = mock(RefreshTokenRepository.class);
        activityLogRepository = mock(ActivityLogRepository.class);

        when(appProperties.frontendBaseUrl()).thenReturn("https://velorix.tech");
    }

    private AuthServiceImpl createService(AuthProperties authProperties) {
        return new AuthServiceImpl(
                userRepository,
                userMapper,
                passwordEncoder,
                tokenProvider,
                authenticationManager,
                refreshTokenService,
                verificationTokenService,
                verificationTokenRepository,
                oauthExchangeCodeRepository,
                activityLogService,
                emailService,
                appProperties,
                currentUserProvider,
                uploadedFileRepository,
                fileStorageService,
                refreshTokenRepository,
                activityLogRepository,
                new BetaProperties(false, List.of()),
                authProperties);
    }

    @Test
    @DisplayName("When requireEmailVerification=false, register keeps verified=false and swallows email delivery failures with a masked warning")
    void registerSucceedsWhenEmailFailsAndKeepsUserUnverified() {
        AuthServiceImpl service = createService(new AuthProperties(false));
        String email = "alice.beta@example.com";
        RegisterRequest request = new RegisterRequest("Alice", "Beta", email, "Password123!", "Password123!");

        when(userRepository.findByEmailIgnoreCase(email)).thenReturn(Optional.empty());
        when(passwordEncoder.encode("Password123!")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User saved = inv.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(verificationTokenService.issue(any(User.class), any(TokenPurpose.class))).thenReturn("tok-123");
        doThrow(new IllegalStateException("Resend sandbox blocked recipient"))
                .when(emailService).sendEmailVerification(any(User.class), anyString());

        Logger authLogger = (Logger) LoggerFactory.getLogger(AuthServiceImpl.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        authLogger.addAppender(appender);

        try {
            assertThatCode(() -> service.register(request)).doesNotThrowAnyException();

            ArgumentCaptor<User> savedCaptor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(savedCaptor.capture());
            assertThat(savedCaptor.getValue().isVerified()).isFalse();

            verify(emailService).sendEmailVerification(any(User.class), anyString());
            assertThat(appender.list).anyMatch(event ->
                    event.getLevel() == Level.WARN
                            && event.getFormattedMessage().contains("a***a@example.com")
                            && !event.getFormattedMessage().contains(email));
        } finally {
            authLogger.detachAppender(appender);
        }
    }

    @Test
    @DisplayName("When requireEmailVerification=false, unverified user can log in cleanly")
    void unverifiedUserCanLoginWhenVerificationOptional() {
        AuthServiceImpl service = createService(new AuthProperties(false));
        UUID id = UUID.randomUUID();
        User unverified = User.builder()
                .id(id)
                .firstName("Bob")
                .lastName("User")
                .email("bob.unverified@example.com")
                .password("hashed")
                .role(Role.USER)
                .verified(false)
                .active(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("bob.unverified@example.com")).thenReturn(Optional.of(unverified));
        when(authenticationManager.authenticate(any())).thenReturn(new UsernamePasswordAuthenticationToken("bob.unverified@example.com", "pw"));
        when(tokenProvider.issueAccessToken(any(), anyString(), anyString()))
                .thenReturn(new JwtTokenProvider.IssuedToken("access", Instant.now(), Instant.now().plusSeconds(900)));
        when(refreshTokenService.issue(any(), anyBoolean()))
                .thenReturn(new RefreshTokenService.IssuedRefreshToken("refresh", Instant.now().plusSeconds(3600), null));
        when(userMapper.toResponse(unverified)).thenReturn(mock(UserResponse.class));

        AuthResponse response = service.login(new LoginRequest("bob.unverified@example.com", "pw", false));
        assertThat(response.accessToken()).isEqualTo("access");
        assertThat(response.refreshToken()).isEqualTo("refresh");
    }

    @Test
    @DisplayName("Default AuthProperties(true) still blocks login for unverified user")
    void defaultRequiresEmailVerificationForLogin() {
        AuthServiceImpl service = createService(new AuthProperties(true));
        User unverified = User.builder()
                .id(UUID.randomUUID())
                .email("strict@example.com")
                .password("hashed")
                .role(Role.USER)
                .verified(false)
                .active(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("strict@example.com")).thenReturn(Optional.of(unverified));
        when(authenticationManager.authenticate(any())).thenReturn(new UsernamePasswordAuthenticationToken("strict@example.com", "pw"));

        assertThatThrownBy(() -> service.login(new LoginRequest("strict@example.com", "pw", false)))
                .isInstanceOf(ForbiddenException.class)
                .hasMessage("Email verification is required before login.");
    }
}
