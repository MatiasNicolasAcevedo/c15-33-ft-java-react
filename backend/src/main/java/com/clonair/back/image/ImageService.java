
package com.clonair.back.image;

import java.util.List;

import com.clonair.back.property.Property;
import org.springframework.web.multipart.MultipartFile;

public interface ImageService {
       
    public Image getOne(String id) throws Exception;
    
    /** Una foto se ve si se ve su propiedad, o si quien pide tiene un viaje ahí. Si no, NotFoundException. */
    public Image getVisible(String id);

    public Image saveOne(MultipartFile input) throws Exception;
    
    public Image updateOne(MultipartFile input, String id) throws Exception;
    
    public List<Image> saveMulti(MultipartFile[] input) throws Exception;
    
    public List<Image> filter(List<Image> imageRepo, String[] imageIds) throws Exception;
    
    public void delete(String id) throws Exception;

    /** Reemplaza el contenido solo si la imagen es de una propiedad del usuario autenticado. */
    public void replaceOwned(MultipartFile input, String id) throws Exception;

    /** Borra solo si la imagen es de una propiedad del usuario autenticado y no es la última que le queda. */
    public void deleteOwned(String id) throws Exception;

    public String getUrl(String id);

    public String generateImageUrl(String id);

    /** Reemplaza las fotos de la propiedad por las nuevas. Sin fotos nuevas, conserva las que tiene. */
    public List<Image> updatePropertyImages(Property existingProperty, List<MultipartFile> newImages) throws Exception;

    /**
     * Deja solo las fotos de `keptIds`, en ese orden, y agrega las nuevas: cada una en su lugar de `newPositions`
     * (desde 0, entre todas las que quedan) o, si es null, al final.
     */
    public List<Image> keepAndAddPropertyImages(Property existingProperty, List<String> keptIds,
            List<MultipartFile> newImages, List<Integer> newPositions) throws Exception;
    
}
