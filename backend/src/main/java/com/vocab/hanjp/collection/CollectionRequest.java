package com.vocab.hanjp.collection;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CollectionRequest(
        @NotBlank(message = "Tên bộ từ không được để trống")
        @Size(max = 150, message = "Tên bộ từ tối đa 150 ký tự")
        String title,

        @NotNull(message = "Vui lòng chọn ngôn ngữ")
        Language language,

        @NotNull(message = "Vui lòng chọn kiểu bộ từ")
        CollectionType collectionType,

        @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
        String description
) {
}
