package com.vocab.hanjp.progress;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record SaveKanaResultsRequest(
        @NotEmpty(message = "Danh sách kết quả không được để trống")
        @Size(max = 200, message = "Mỗi lần gửi tối đa 200 ký tự")
        @Valid
        List<KanaResultItem> results
) {
}
