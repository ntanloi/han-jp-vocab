package com.vocab.hanjp.common.text;

import static org.assertj.core.api.Assertions.assertThat;

import java.text.Normalizer;
import org.junit.jupiter.api.Test;

class TextNormalizerTest {

    @Test
    void normalizesNfdToNfcAndCollapsesWhitespace() {
        String nfd = Normalizer.normalize("がくせい", Normalizer.Form.NFD);
        assertThat(TextNormalizer.normalize("  " + nfd + "   học   sinh  "))
                .isEqualTo("がくせい học sinh");
        assertThat(TextNormalizer.normalizeKey(nfd)).isEqualTo("がくせい");
    }

    @Test
    void nullableTrimReturnsNullForBlankValues() {
        assertThat(TextNormalizer.nullableTrim(null)).isNull();
        assertThat(TextNormalizer.nullableTrim("   \t  ")).isNull();
        assertThat(TextNormalizer.nullableTrim("  ví dụ  ")).isEqualTo("ví dụ");
    }
}
