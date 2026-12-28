package com.vocab.hanjp.progress;

import com.vocab.hanjp.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping("/overview")
    public ResponseEntity<ProgressOverviewResponse> getOverview(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(progressService.getOverview(requireUserId(currentUser)));
    }

    @PostMapping("/words/review")
    public ResponseEntity<Map<String, Integer>> saveWordReview(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody SaveWordReviewRequest request
    ) {
        int updatedCount = progressService.saveWordReview(requireUserId(currentUser), request);
        return ResponseEntity.ok(Map.of("updatedCount", updatedCount));
    }

    private Long requireUserId(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        return currentUser.id();
    }
}
