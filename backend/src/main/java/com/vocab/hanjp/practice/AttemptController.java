package com.vocab.hanjp.practice;

import com.vocab.hanjp.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/attempts")
public class AttemptController {

    private final PracticeService practiceService;

    public AttemptController(PracticeService practiceService) {
        this.practiceService = practiceService;
    }

    @PostMapping
    public ResponseEntity<AttemptResponse> create(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateAttemptRequest request
    ) {
        AttemptResponse created = practiceService.recordAttempt(requireUserId(currentUser), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<AttemptResponse>> list(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) Long collectionId
    ) {
        return ResponseEntity.ok(practiceService.listAttempts(requireUserId(currentUser), collectionId));
    }

    private Long requireUserId(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        return currentUser.id();
    }
}
