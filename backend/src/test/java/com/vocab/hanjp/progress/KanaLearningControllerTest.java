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
import java.time.LocalDate;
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

@WebMvcTest(KanaLearningController.class)
@Import(SecurityConfig.class)
class KanaLearningControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private KanaLearningService learningService;

    private Cookie authCookie() {
        User user = new User("lan@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 1L);
        ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return new Cookie("access_token", jwtService.generateToken(user));
    }

    @Test
    void endpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/kana/learn-state"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/kana/sessions")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void recordSessionAndLearnStateReturnExpectedJson() throws Exception {
        Cookie cookie = authCookie();
        String uuid = "11111111-1111-1111-1111-111111111111";

        when(learningService.recordSession(eq(1L), any(CreateKanaSessionRequest.class)))
                .thenReturn(new CreateKanaSessionResponse(
                        uuid,
                        "hira-basic-A-1",
                        LocalDate.of(2027, 1, 2),
                        100,
                        15,
                        false,
                        List.of()
                ));
        when(learningService.getLearnState(1L, LocalDate.of(2027, 1, 2)))
                .thenReturn(new LearnStateResponse(
                        List.of(new LessonProgressSummary("hira-basic-A-1", 1, 100)),
                        1,
                        15,
                        3
                ));

        CreateKanaSessionRequest request = new CreateKanaSessionRequest(
                uuid,
                "hira-basic-A-1",
                LocalDate.of(2027, 1, 2),
                100,
                List.of(new KanaResultItem("あ", ScriptType.HIRAGANA, true))
        );

        mockMvc.perform(post("/api/kana/sessions")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.xp").value(15))
                .andExpect(jsonPath("$.duplicate").value(false));

        mockMvc.perform(get("/api/kana/learn-state")
                        .param("today", "2027-01-02")
                        .cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.streakDays").value(1))
                .andExpect(jsonPath("$.todayXp").value(15))
                .andExpect(jsonPath("$.dueCount").value(3))
                .andExpect(jsonPath("$.lessons[0].lessonId").value("hira-basic-A-1"));
    }
}
