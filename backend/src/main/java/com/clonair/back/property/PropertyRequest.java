package com.clonair.back.property;

import com.clonair.back.common.validation.OneOf;
import com.clonair.back.common.validation.UploadedImages;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.groups.Default;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Alta y edición de una propiedad. Los números son objetos para distinguir un dato que falta de un cero. */
public record PropertyRequest(
        @NotBlank(message = "es obligatorio")
        @Size(max = 100, message = "admite hasta {max} caracteres")
        String title,

        @NotNull(message = "es obligatorio")
        @OneOf(Category.class)
        String category,

        @NotNull(message = "es obligatorio")
        @OneOf(SubCategory.class)
        String subCategory,

        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String description,

        // El máximo también descarta Infinity, que MySQL no puede guardar.
        @NotNull(message = "es obligatorio")
        @Positive(message = "debe ser mayor a 0")
        @DecimalMax(value = "1000000", message = "admite hasta {value}")
        Double value,

        @NotNull(message = "es obligatorio")
        Boolean active,

        // Al editar puede faltar: se conservan las fotos que ya tiene la propiedad.
        @NotNull(message = "es obligatorio", groups = OnCreate.class)
        @UploadedImages
        List<MultipartFile> images,

        // Solo para editar: ids de las fotos que se conservan, en su orden nuevo; las de `images` se agregan.
        // Si falta, `images` reemplaza a todas.
        List<String> keptImageIds,

        // Solo con `keptImageIds`: lugar final de cada foto de `images`, desde 0. Si falta, van al final.
        List<Integer> newImagePositions,

        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String country,

        @NotBlank(message = "es obligatorio")
        @Size(max = 255, message = "admite hasta {max} caracteres")
        String city,

        @NotNull(message = "es obligatorio")
        @Positive(message = "debe ser mayor a 0")
        Integer bathroom,

        @NotNull(message = "es obligatorio")
        @Positive(message = "debe ser mayor a 0")
        Integer bed,

        @NotNull(message = "es obligatorio")
        @Positive(message = "debe ser mayor a 0")
        Integer bedroom,

        @NotNull(message = "es obligatorio")
        List<@OneOf(ServiceType.class) String> services
    ){

    /** Reglas del alta: todas las de la edición y, además, al menos una foto. */
    public interface OnCreate extends Default { }

    public PropertyRequest {
        // Un selector de archivos sin elegir nada manda una parte vacía: es lo mismo que no mandar fotos.
        if (images != null && !images.isEmpty() && images.stream().allMatch(MultipartFile::isEmpty)) {
            images = null;
        }
        // En multipart los navegadores mandan cada salto de línea como \r\n: contaría doble contra el máximo.
        if (description != null) {
            description = description.replace("\r\n", "\n");
        }
    }
}
