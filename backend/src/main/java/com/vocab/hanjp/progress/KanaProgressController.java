package com.vocab.hanjp.progress;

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
@RequestMapping("/api/kana/progress")
public class KanaProgressController {

    private final KanaProgressService service;

    public KanaProgressController(KanaProgressService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<KanaProgressResponse>> list(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) ScriptType scriptType
    ) {
        return ResponseEntity.ok(service.list(requireUserId(currentUser), scriptType));
    }

    @PostMapping("/results")
    public ResponseEntity<List<KanaProgressResponse>> saveResults(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody SaveKanaResultsRequest request
    ) {
        return ResponseEntity.ok(service.saveResults(requireUserId(currentUser), request));
    }

    private Long requireUserId(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        return currentUser.id();
    }
}
