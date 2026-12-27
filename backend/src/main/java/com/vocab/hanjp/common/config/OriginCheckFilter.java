package com.vocab.hanjp.common.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.common.web.ApiErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Verifies Origin/Referer on state-changing requests to mitigate CSRF when using HttpOnly cookies.
 */
public class OriginCheckFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(OriginCheckFilter.class);
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    private final Set<String> allowedOrigins;
    private final ObjectMapper objectMapper;

    public OriginCheckFilter(CorsProperties corsProperties, ObjectMapper objectMapper) {
        this.allowedOrigins = corsProperties.getAllowedOriginList().stream()
                .map(OriginCheckFilter::normalizeOrigin)
                .filter(origin -> !origin.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return SAFE_METHODS.contains(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String sourceOrigin = resolveSourceOrigin(request);
        if (sourceOrigin != null) {
            String normalizedSource = normalizeOrigin(sourceOrigin);
            String serverOrigin = normalizeOrigin(buildRequestOrigin(request));
            if (!allowedOrigins.contains(normalizedSource) && !normalizedSource.equals(serverOrigin)) {
                log.warn("Blocked {} {} from disallowed origin: {}",
                        request.getMethod(), request.getRequestURI(), sourceOrigin);
                writeForbiddenResponse(request, response);
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private String resolveSourceOrigin(HttpServletRequest request) {
        String origin = request.getHeader(HttpHeaders.ORIGIN);
        if (origin != null && !origin.isBlank()) {
            return origin;
        }
        String referer = request.getHeader(HttpHeaders.REFERER);
        if (referer != null && !referer.isBlank()) {
            try {
                URI uri = URI.create(referer.trim());
                if (uri.getScheme() != null && uri.getRawAuthority() != null) {
                    return uri.getScheme() + "://" + uri.getRawAuthority();
                }
            } catch (IllegalArgumentException ex) {
                return referer;
            }
        }
        return null;
    }

    private String buildRequestOrigin(HttpServletRequest request) {
        String scheme = request.getScheme();
        int port = request.getServerPort();
        boolean isDefaultPort = ("http".equalsIgnoreCase(scheme) && port == 80)
                || ("https".equalsIgnoreCase(scheme) && port == 443);
        return isDefaultPort
                ? scheme + "://" + request.getServerName()
                : scheme + "://" + request.getServerName() + ":" + port;
    }

    private static String normalizeOrigin(String origin) {
        String trimmed = origin.trim();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed.toLowerCase(Locale.ROOT);
    }

    private void writeForbiddenResponse(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiErrorResponse error = new ApiErrorResponse(
                HttpStatus.FORBIDDEN.value(),
                HttpStatus.FORBIDDEN.getReasonPhrase(),
                "Nguồn yêu cầu (Origin) không được phép",
                request.getRequestURI(),
                Instant.now(),
                Map.of()
        );
        objectMapper.writeValue(response.getWriter(), error);
    }
}
