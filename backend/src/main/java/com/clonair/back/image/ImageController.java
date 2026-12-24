
package com.clonair.back.image;

import com.clonair.back.common.validation.UploadedImages;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("v1/api/img")
public class ImageController {
    
    private final ImageService imageService;

    @GetMapping("/{id}/url")
    public ResponseEntity<String> getImageUrl(@PathVariable String id) throws Exception {
        String imageUrl = imageService.getUrl(id);
        return ResponseEntity.ok(imageUrl);
    }

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> getImageData(@PathVariable String id) throws Exception {
        Image image = imageService.getVisible(id);
        HttpHeaders headers = new HttpHeaders();
        if (ImageFormat.isAllowed(image.getMime())) {
            headers.setContentType(MediaType.valueOf(image.getMime()));
        } else {
            // Filas anteriores a la validación: se descargan, nunca se muestran en el origen de la API.
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            headers.setContentDisposition(ContentDisposition.attachment().build());
        }
        return new ResponseEntity<>(image.getContent(), headers, HttpStatus.OK);
    }

    // No hay alta de imágenes sueltas: se cargan con su propiedad, que es la que tiene dueño.

    @PutMapping("/{id}")
    public ResponseEntity<Void> updateImage(@PathVariable String id, @RequestParam("file") @UploadedImages(message = "debe ser una foto de hasta 10 MB") MultipartFile file) throws Exception {
        imageService.replaceOwned(file, id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteImage(@PathVariable String id) throws Exception {
        imageService.deleteOwned(id);
        return ResponseEntity.noContent().build();
    }

}
