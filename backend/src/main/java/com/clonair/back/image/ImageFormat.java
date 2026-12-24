package com.clonair.back.image;

import com.clonair.back.common.error.BadRequestException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Map;

/** Formatos aceptados. Se reconocen por la firma del contenido: el tipo que declara el cliente no es confiable. */
public enum ImageFormat {
    JPEG("image/jpeg"),
    PNG("image/png"),
    WEBP("image/webp");

    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] RIFF = "RIFF".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] WEBP_TAG = "WEBP".getBytes(StandardCharsets.US_ASCII);

    private final String mime;

    ImageFormat(String mime) {
        this.mime = mime;
    }

    public String getMime() {
        return mime;
    }

    /** `field` es el campo del pedido que trajo el archivo: a él se le atribuye el error. */
    public static ImageFormat detect(byte[] content, String field) {
        if (hasBytesAt(content, 0, JPEG_SIGNATURE)) {
            return JPEG;
        }
        if (hasBytesAt(content, 0, PNG_SIGNATURE)) {
            return PNG;
        }
        // WebP: "RIFF" + 4 bytes de tamaño + "WEBP".
        if (hasBytesAt(content, 0, RIFF) && hasBytesAt(content, 8, WEBP_TAG)) {
            return WEBP;
        }
        throw new BadRequestException(Map.of(field, "solo admite fotos JPEG, PNG o WebP"));
    }

    public static boolean isAllowed(String mime) {
        return Arrays.stream(values()).anyMatch(format -> format.mime.equals(mime));
    }

    private static boolean hasBytesAt(byte[] content, int offset, byte[] expected) {
        int end = offset + expected.length;
        return content.length >= end && Arrays.equals(content, offset, end, expected, 0, expected.length);
    }
}
