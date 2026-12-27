package com.vocab.hanjp.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        JwtProperties properties = new JwtProperties();
        properties.setSecret("test-secret-key-that-is-at-least-32-bytes-long");
        JwtService jwtService = new JwtService(properties);
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void registerNormalizesEmailHashesPasswordAndReturnsCookie() {
        when(userRepository.existsByEmail("lan@example.com")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            ReflectionTestUtils.setField(user, "id", 1L);
            ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
            return user;
        });

        AuthResult result = authService.register(new RegisterRequest("  LAN@Example.COM ", "secret123", "  Lan  "));

        assertThat(result.user().id()).isEqualTo(1L);
        assertThat(result.user().email()).isEqualTo("lan@example.com");
        assertThat(result.user().displayName()).isEqualTo("Lan");
        assertThat(result.cookie().isHttpOnly()).isTrue();
        assertThat(result.cookie().getValue()).isNotBlank();
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmail("lan@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("lan@example.com", "secret123", "Lan")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void loginRejectsWrongPasswordWithGenericUnauthorized() {
        User existing = new User("lan@example.com", passwordEncoder.encode("correct-pass"), "Lan");
        when(userRepository.findByEmail("lan@example.com")).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> authService.login(new LoginRequest("lan@example.com", "wrong-pass")))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(rse.getReason()).isEqualTo("Email hoặc mật khẩu không đúng");
                });
    }
}
