package com.vocab.hanjp.progress;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vocab.hanjp.auth.JwtService;
import com.vocab.hanjp.auth.User;
import com.vocab.hanjp.auth.UserRepository;
import com.vocab.hanjp.common.config.SecurityConfig;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ProgressController.class)
@Import(SecurityConfig.class)
class ProgressControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ProgressService progressService;

    private Cookie authCookie() {
        User user = new User("lan@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 1L);
        ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return new Cookie("access_token", jwtService.generateToken(user));
    }

    @Test
    void progressOverviewRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/progress/overview"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getOverviewAndSaveReviewReturnOk() throws Exception {
        Cookie cookie = authCookie();
        ProgressSummaryResponse summary = new ProgressSummaryResponse(2, 12, 8, 5, 16, 20, 80, 2, 1, 10, 208, 6, 40);
        when(progressService.getOverview(1L))
                .thenReturn(new ProgressOverviewResponse(summary, List.of(), List.of(), List.of()));
        when(progressService.saveWordReview(eq(1L), any(SaveWordReviewRequest.class))).thenReturn(1);

        mockMvc.perform(get("/api/progress/overview").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.accuracyPercent").value(80))
                .andExpect(jsonPath("$.summary.kanaMasteredCount").value(10));

        mockMvc.perform(post("/api/progress/words/review")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new SaveWordReviewRequest(List.of(new ReviewWordResultItem(100L, true))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updatedCount").value(1));
    }
}
