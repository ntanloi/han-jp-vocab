package com.vocab.hanjp.practice;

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

@WebMvcTest(AttemptController.class)
@Import(SecurityConfig.class)
class AttemptControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private PracticeService practiceService;

    private Cookie authCookie() {
        User user = new User("lan@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 1L);
        ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return new Cookie("access_token", jwtService.generateToken(user));
    }

    @Test
    void attemptsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/attempts"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createAttemptReturnsCreated() throws Exception {
        Cookie cookie = authCookie();
        AttemptResponse saved = new AttemptResponse(
                7L, 10L, QuizType.FILL_BLANK, 3, 4, 30, List.of(2L), Instant.parse("2026-12-27T05:00:00Z")
        );
        when(practiceService.recordAttempt(eq(1L), any(CreateAttemptRequest.class))).thenReturn(saved);

        CreateAttemptRequest request = new CreateAttemptRequest(
                10L, QuizType.FILL_BLANK, 3, 4, 30, List.of(1L, 3L, 4L), List.of(2L)
        );

        mockMvc.perform(post("/api/attempts")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.quizType").value("FILL_BLANK"))
                .andExpect(jsonPath("$.wrongWordIds[0]").value(2));
    }
}
