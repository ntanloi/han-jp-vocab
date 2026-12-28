package com.vocab.hanjp.word;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record WordRequest(
        @NotBlank(message = "Từ không được để trống")
        @Size(max = 200, message = "Từ tối đa 200 ký tự")
        String term,

        @Size(max = 200, message = "Cách đọc tối đa 200 ký tự")
        String reading,

        @NotBlank(message = "Nghĩa không được để trống")
        @Size(max = 500, message = "Nghĩa tối đa 500 ký tự")
        String meaning,

        @Size(max = 2000, message = "Câu ví dụ tối đa 2000 ký tự")
        String exampleSentence,

        @Size(max = 2000, message = "Ghi chú tối đa 2000 ký tự")
        String note
) {
}
