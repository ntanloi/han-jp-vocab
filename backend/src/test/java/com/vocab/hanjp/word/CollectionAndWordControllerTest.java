package com.vocab.hanjp.word;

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
import com.vocab.hanjp.collection.CollectionController;
import com.vocab.hanjp.collection.CollectionRequest;
import com.vocab.hanjp.collection.CollectionResponse;
import com.vocab.hanjp.collection.CollectionType;
import com.vocab.hanjp.collection.Language;
import com.vocab.hanjp.collection.VocabCollectionService;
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

@WebMvcTest({CollectionController.class, WordController.class})
@Import(SecurityConfig.class)
class CollectionAndWordControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private VocabCollectionService collectionService;

    @MockitoBean
    private WordService wordService;

    private Cookie authCookieForUser1() {
        User user = new User("lan@example.com", "hashed", "Lan");
        ReflectionTestUtils.setField(user, "id", 1L);
        ReflectionTestUtils.setField(user, "createdAt", Instant.parse("2026-12-27T04:00:00Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return new Cookie("access_token", jwtService.generateToken(user));
    }

    @Test
    void collectionsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/collections"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createCollectionReturnsCreatedResponse() throws Exception {
        Cookie cookie = authCookieForUser1();
        CollectionResponse created = new CollectionResponse(
                10L, "Bài 1", Language.JA, CollectionType.LESSON, null,
                0, 0, false, false, 4, Instant.now(), Instant.now()
        );
        when(collectionService.create(eq(1L), any(CollectionRequest.class))).thenReturn(created);

        mockMvc.perform(post("/api/collections")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CollectionRequest("Bài 1", Language.JA, CollectionType.LESSON, null))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.language").value("JA"))
                .andExpect(jsonPath("$.wordsNeeded").value(4));
    }

    @Test
    void batchCreateWordsReturnsCounts() throws Exception {
        Cookie cookie = authCookieForUser1();
        BatchCreateWordsResponse response = new BatchCreateWordsResponse(
                List.of(new WordResponse(100L, 10L, "学生", "がくせい", "học sinh", null, null, false, Instant.now(), Instant.now())),
                1,
                1,
                List.of("学校")
        );
        when(wordService.createBatch(eq(1L), eq(10L), any(BatchCreateWordsRequest.class))).thenReturn(response);

        BatchCreateWordsRequest request = new BatchCreateWordsRequest(
                List.of(
                        new WordRequest("学生", "がくせい", "học sinh", null, null),
                        new WordRequest("学校", "がっこう", "trường học", null, null)
                ),
                true
        );

        mockMvc.perform(post("/api/collections/10/words/batch")
                        .cookie(cookie)
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.createdCount").value(1))
                .andExpect(jsonPath("$.skippedCount").value(1))
                .andExpect(jsonPath("$.duplicateTerms[0]").value("学校"));
    }
}
