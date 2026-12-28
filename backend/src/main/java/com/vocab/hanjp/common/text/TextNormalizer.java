package com.vocab.hanjp.common.text;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Normalizes Unicode text (NFC) and whitespace for consistent duplicate detection and grading.
 */
public final class TextNormalizer {

    private TextNormalizer() {
    }

    public static String normalize(String input) {
        if (input == null) {
            return "";
        }
        return Normalizer.normalize(input, Normalizer.Form.NFC)
                .trim()
                .replaceAll("\\s+", " ");
    }

    public static String normalizeKey(String input) {
        return normalize(input).toLowerCase(Locale.ROOT);
    }

    public static String nullableTrim(String input) {
        String normalized = normalize(input);
        return normalized.isEmpty() ? null : normalized;
    }
}
