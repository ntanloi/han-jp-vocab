package com.vocab.hanjp.progress;

import com.vocab.hanjp.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/kana")
public class KanaLearningController {

    private final KanaLearningService learningService;

    public KanaLearningController(KanaLearningService learningService) {
        this.learningService = learningService;
    }

    @PostMapping("/sessions")
    public ResponseEntity<CreateKanaSessionResponse> recordSession(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateKanaSessionRequest request
    ) {
        CreateKanaSessionResponse response = learningService.recordSession(
                requireUserId(currentUser),
                request
        );
        return ResponseEntity.status(response.duplicate() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/learn-state")
    public ResponseEntity<LearnStateResponse> getLearnState(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(learningService.getLearnState(requireUserId(currentUser), today));
    }

    private Long requireUserId(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        return currentUser.id();
    }
}
