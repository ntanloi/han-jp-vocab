package com.vocab.hanjp.practice;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateAttemptRequest(
        @NotNull(message = "Thiếu mã bộ từ")
        Long collectionId,

        @NotNull(message = "Thiếu loại bài luyện tập")
        QuizType quizType,

        @Min(value = 0, message = "Điểm không hợp lệ")
        int score,

        @Min(value = 1, message = "Số câu hỏi phải lớn hơn 0")
        @Max(value = 500, message = "Số câu hỏi vượt quá giới hạn")
        int totalQuestions,

        @Min(value = 0, message = "Thời gian không hợp lệ")
        @Max(value = 86400, message = "Thời gian vượt quá giới hạn")
        int durationSeconds,

        @Size(max = 500, message = "Danh sách từ đúng quá lớn")
        List<Long> correctWordIds,

        @Size(max = 500, message = "Danh sách từ sai quá lớn")
        List<Long> wrongWordIds
) {
}
