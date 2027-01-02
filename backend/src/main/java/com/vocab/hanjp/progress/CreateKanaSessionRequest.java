package com.vocab.hanjp.progress;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record CreateKanaSessionRequest(
        @NotBlank(message = "Thiếu mã phiên học")
        @Size(max = 36, message = "Mã phiên học tối đa 36 ký tự")
        String sessionId,

        @Size(max = 40, message = "Mã bài học tối đa 40 ký tự")
        String lessonId,

        @NotNull(message = "Thiếu ngày học")
        LocalDate activityDate,

        @Min(value = 0, message = "Độ chính xác không hợp lệ")
        @Max(value = 100, message = "Độ chính xác không hợp lệ")
        int accuracyPercent,

        @NotNull(message = "Danh sách kết quả không được để trống")
        @Size(max = 200, message = "Mỗi phiên gửi tối đa 200 ký tự")
        @Valid
        List<KanaResultItem> results
) {
}
