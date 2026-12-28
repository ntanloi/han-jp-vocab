package com.vocab.hanjp.word;

import com.vocab.hanjp.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class WordController {

    private final WordService wordService;

    public WordController(WordService wordService) {
        this.wordService = wordService;
    }

    @GetMapping("/collections/{collectionId}/words")
    public ResponseEntity<List<WordResponse>> listByCollection(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long collectionId
    ) {
        return ResponseEntity.ok(wordService.listByCollection(requireUserId(currentUser), collectionId));
    }

    @PostMapping("/collections/{collectionId}/words")
    public ResponseEntity<WordResponse> createSingle(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long collectionId,
            @Valid @RequestBody WordRequest request
    ) {
        WordResponse created = wordService.createSingle(requireUserId(currentUser), collectionId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/collections/{collectionId}/words/batch")
    public ResponseEntity<BatchCreateWordsResponse> createBatch(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long collectionId,
            @Valid @RequestBody BatchCreateWordsRequest request
    ) {
        BatchCreateWordsResponse result = wordService.createBatch(
                requireUserId(currentUser),
                collectionId,
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PutMapping("/words/{id}")
    public ResponseEntity<WordResponse> update(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @Valid @RequestBody WordRequest request
    ) {
        return ResponseEntity.ok(wordService.update(requireUserId(currentUser), id, request));
    }

    @DeleteMapping("/words/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        wordService.delete(requireUserId(currentUser), id);
        return ResponseEntity.noContent().build();
    }

    private Long requireUserId(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        return currentUser.id();
    }
}
