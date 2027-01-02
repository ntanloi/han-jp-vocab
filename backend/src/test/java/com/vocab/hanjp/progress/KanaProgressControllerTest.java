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

@WebMvcTest(KanaProgressController.class)
@Import(SecurityConfig.class)
class KanaProgressControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private KanaProgressService service;

    private Cookie authCookie() {
        User user = new User("lan@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 1L);
        ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return new Cookie("access_token", jwtService.generateToken(user));
    }

    @Test
    void kanaProgressRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/kana/progress"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void saveResultsReturnsUpdatedProgress() throws Exception {
        Cookie cookie = authCookie();
        when(service.saveResults(eq(1L), any(SaveKanaResultsRequest.class))).thenReturn(List.of(
                new KanaProgressResponse(
                        1L,
                        "あ",
                        ScriptType.HIRAGANA,
                        1,
                        1,
                        Instant.parse("2026-12-28T06:00:00Z"),
                        1,
                        0,
                        Instant.parse("2026-12-28T02:00:00Z")
                )
        ));

        SaveKanaResultsRequest request = new SaveKanaResultsRequest(List.of(
                new KanaResultItem("あ", ScriptType.HIRAGANA, true)
        ));

        mockMvc.perform(post("/api/kana/progress/results")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].kanaChar").value("あ"))
                .andExpect(jsonPath("$[0].masteryLevel").value(1));
    }
}
