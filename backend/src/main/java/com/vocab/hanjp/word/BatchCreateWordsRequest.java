package com.vocab.hanjp.word;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record BatchCreateWordsRequest(
        @NotEmpty(message = "Danh sách từ không được để trống")
        @Size(max = 500, message = "Mỗi lần chỉ nhập tối đa 500 từ")
        @Valid
        List<WordRequest> words,

        Boolean skipDuplicates
) {
    public boolean shouldSkipDuplicates() {
        return skipDuplicates == null || skipDuplicates;
    }
}
