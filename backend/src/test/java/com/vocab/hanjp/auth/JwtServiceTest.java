package com.vocab.hanjp.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

class JwtServiceTest {

    private JwtProperties validProperties(boolean secure) {
        JwtProperties properties = new JwtProperties();
        properties.setSecret("test-secret-key-that-is-at-least-32-bytes-long");
        properties.setCookieName("access_token");
        properties.setCookieSecure(secure);
        properties.setExpirationDays(7);
        return properties;
    }

    @Test
    void generateAndParseTokenReturnsUserId() {
        JwtService jwtService = new JwtService(validProperties(false));
        User user = new User("user@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 42L);

        String token = jwtService.generateToken(user);
        Optional<Long> parsed = jwtService.parseUserId(token);

        assertThat(parsed).contains(42L);
    }

    @Test
    void parseUserIdReturnsEmptyForInvalidToken() {
        JwtService jwtService = new JwtService(validProperties(false));

        assertThat(jwtService.parseUserId("not-a-jwt")).isEmpty();
        assertThat(jwtService.parseUserId("")).isEmpty();
    }

    @Test
    void constructorRejectsShortSecret() {
        JwtProperties properties = new JwtProperties();
        properties.setSecret("too-short");

        assertThatThrownBy(() -> new JwtService(properties))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 bytes");
    }

    @Test
    void cookiesAndExtractionFollowHttpOnlyLaxContract() {
        JwtService jwtService = new JwtService(validProperties(true));

        ResponseCookie authCookie = jwtService.createAuthCookie("jwt-value");
        assertThat(authCookie.getName()).isEqualTo("access_token");
        assertThat(authCookie.getValue()).isEqualTo("jwt-value");
        assertThat(authCookie.isHttpOnly()).isTrue();
        assertThat(authCookie.isSecure()).isTrue();
        assertThat(authCookie.getSameSite()).isEqualTo("Lax");
        assertThat(authCookie.getPath()).isEqualTo("/");
        assertThat(authCookie.getMaxAge()).isEqualTo(Duration.ofDays(7));

        ResponseCookie logoutCookie = jwtService.createLogoutCookie();
        assertThat(logoutCookie.getValue()).isEmpty();
        assertThat(logoutCookie.getMaxAge()).isEqualTo(Duration.ZERO);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new jakarta.servlet.http.Cookie("access_token", "jwt-value"));
        assertThat(jwtService.extractTokenFromRequest(request)).contains("jwt-value");
    }
}
