package com.vocab.hanjp.progress;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record SaveWordReviewRequest(
        @NotEmpty(message = "Danh sách ôn tập không được để trống")
        @Size(max = 200, message = "Mỗi lượt ôn tối đa 200 từ")
        @Valid
        List<ReviewWordResultItem> results
) {
}
