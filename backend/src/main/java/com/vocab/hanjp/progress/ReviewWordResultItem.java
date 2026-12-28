package com.vocab.hanjp.progress;

import jakarta.validation.constraints.NotNull;

public record ReviewWordResultItem(
        @NotNull(message = "Thiếu mã từ vựng")
        Long wordId,

        boolean correct
) {
}
