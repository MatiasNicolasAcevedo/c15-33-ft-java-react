package com.clonair.back.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

/**
 * Entre 1 y 10 fotos con contenido, de hasta 10 MB cada una. Sirve para una lista o para un archivo suelto.
 * El formato lo reconoce ImageFormat al guardar. Un null se acepta: para exigirlo, @NotNull.
 */
@Constraint(validatedBy = {UploadedImages.ListValidator.class, UploadedImages.FileValidator.class})
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface UploadedImages {
    int MAX_COUNT = 10;
    long MAX_BYTES = 10L * 1024 * 1024;

    String MESSAGE = "admite de 1 a " + MAX_COUNT + " fotos de hasta 10 MB cada una";

    String message() default MESSAGE;
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class ListValidator implements ConstraintValidator<UploadedImages, List<MultipartFile>> {
        @Override
        public boolean isValid(List<MultipartFile> files, ConstraintValidatorContext context) {
            // Un selector de archivos sin elegir nada manda una parte vacía: no cuenta como foto.
            return files == null || files.size() <= MAX_COUNT
                    && files.stream().anyMatch(file -> !file.isEmpty())
                    && files.stream().allMatch(file -> file.getSize() <= MAX_BYTES);
        }
    }

    class FileValidator implements ConstraintValidator<UploadedImages, MultipartFile> {
        @Override
        public boolean isValid(MultipartFile file, ConstraintValidatorContext context) {
            return file == null || !file.isEmpty() && file.getSize() <= MAX_BYTES;
        }
    }
}
