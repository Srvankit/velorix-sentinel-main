package com.velorix.sentinel.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.velorix.sentinel.dto.auth.AuthResponse;
import com.velorix.sentinel.entity.User;
import com.velorix.sentinel.repository.ActivityLogRepository;
import com.velorix.sentinel.repository.RefreshTokenRepository;
import com.velorix.sentinel.repository.UploadedFileRepository;
import com.velorix.sentinel.repository.UserRepository;
import com.velorix.sentinel.repository.VerificationTokenRepository;
import com.velorix.sentinel.service.AuthService;
import java.nio.ByteBuffer;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "velorix.auth.require-email-verification=false"
})
@DisplayName("Optional Email Verification Integration Tests (require-email-verification=false)")
class OptionalEmailVerificationIntegrationTest {

    private static final String PASSWORD = "Str0ng!Passw0rd";
    private static final int PCAP_MAGIC = 0xa1b2c3d4;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private VerificationTokenRepository verificationTokenRepository;

    @Autowired
    private ActivityLogRepository activityLogRepository;

    @Autowired
    private UploadedFileRepository uploadedFileRepository;

    @BeforeEach
    @AfterEach
    void cleanUp() {
        uploadedFileRepository.deleteAll();
        activityLogRepository.deleteAll();
        verificationTokenRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Unverified user registers (emailVerificationRequired=false), logs in, uploads capture, and preserves OAuth unverified takeover defense")
    void unverifiedUserCanRegisterLoginUploadAndStillAllowsOAuthTakeoverDefense() throws Exception {
        String email = "public.beta.%s@velorix.io".formatted(System.nanoTime());

        // 1. Register -> 201 with emailVerificationRequired=false; stored user keeps verified=false
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "firstName", "Public",
                                "lastName", "Tester",
                                "email", email,
                                "password", PASSWORD,
                                "confirmPassword", PASSWORD))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.emailVerificationRequired").value(false));

        User registered = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(registered.isVerified()).isFalse();

        // 2. Unverified password login succeeds with 200 OK
        String loginBody = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isString())
                .andExpect(jsonPath("$.data.user.verified").value(false))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String accessToken = objectMapper.readTree(loginBody).path("data").path("accessToken").asText();
        assertThat(accessToken).isNotBlank();

        // 3. Unverified user can upload capture cleanly (not blocked by EMAIL_NOT_VERIFIED)
        byte[] pcapBytes = new byte[128];
        ByteBuffer.wrap(pcapBytes).putInt(PCAP_MAGIC);
        MockMultipartFile capture = new MockMultipartFile("file", "beta-sample.pcap", "application/vnd.tcpdump.pcap", pcapBytes);

        mockMvc.perform(multipart("/api/v1/files/upload")
                        .file(capture)
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));

        // 4. OAuth Scenario 3A still detects unverified user (is_verified=false), revokes prior tokens, and transitions to verified OAuth account
        String providerId = "google-sub-" + UUID.randomUUID();
        AuthResponse oauthResponse = authService.loginWithOAuth("google", providerId, email, "Public", "Tester", true);
        assertThat(oauthResponse.accessToken()).isNotBlank();

        User transitioned = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(transitioned.isVerified()).isTrue();
        assertThat(transitioned.getOauthProvider()).isEqualTo("google");
        assertThat(transitioned.getOauthProviderId()).isEqualTo(providerId);
    }
}
