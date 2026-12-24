package com.clonair.back.image;

import com.clonair.back.common.error.BadRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageFormatTest {

    @Test
    void detect_whenSignatureIsKnown_returnsFormat() {
        assertThat(ImageFormat.detect(latin1("\u00FF\u00D8\u00FF\u00E0..."), "images")).isEqualTo(ImageFormat.JPEG);
        assertThat(ImageFormat.detect(latin1("\u0089PNG\r\n\u001A\n..."), "images")).isEqualTo(ImageFormat.PNG);
        assertThat(ImageFormat.detect(latin1("RIFF\u0001\u0002\u0003\u0004WEBPVP8 "), "images")).isEqualTo(ImageFormat.WEBP);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "\u00FF\u00D8", "\u0089PNG", "RIFF", "RIFF1234WAVE", "GIF89a", "<svg/>", " \u00FF\u00D8\u00FF"})
    void detect_whenSignatureIsUnknownOrTruncated_throwsBadRequest(String content) {
        assertThatThrownBy(() -> ImageFormat.detect(latin1(content), "images"))
                .isInstanceOfSatisfying(BadRequestException.class, exception ->
                        assertThat(exception.getErrors()).containsOnlyKeys("images"));
    }

    private static byte[] latin1(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }
}
