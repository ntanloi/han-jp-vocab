package com.vocab.hanjp.progress;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record KanaResultItem(
        @NotBlank(message = "Ký tự kana không được để trống")
        @Size(max = 16, message = "Ký tự kana tối đa 16 ký tự")
        String kanaChar,

        @NotNull(message = "Thiếu loại bảng chữ cái")
        ScriptType scriptType,

        boolean correct
) {
}
