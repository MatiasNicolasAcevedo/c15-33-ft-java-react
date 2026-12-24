
package com.clonair.back.image;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;

import com.clonair.back.common.error.BadRequestException;
import com.clonair.back.common.error.ConflictException;
import com.clonair.back.common.error.ForbiddenException;
import com.clonair.back.common.error.NotFoundException;
import com.clonair.back.common.validation.UploadedImages;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.reservation.ReservationRepository;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import static com.clonair.back.security.utils.Utils.obtenerUserDetails;
import static com.clonair.back.security.utils.Utils.obtenerUsuarioActual;

@Service
@Data
@RequiredArgsConstructor
public class ImageServiceImp implements ImageService{

    private final ImageRepository imageRepository;
    private final ReservationRepository reservationRepository;
    private final PropertyRepository propertyRepository;
    
    /**
     * Recupera un obj imagen por el nombre
     *@param -id de la imagen
     *@return el obj imagen; si no existe, NotFoundException
     */
    @Override
    @Transactional(readOnly = true)
    public Image getOne(String id) throws Exception{
        return imageRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Image not found"));
    }
    
    @Override
    @Transactional(readOnly = true)
    public Image getVisible(String id) {
        return imageRepository.findById(id)
                .filter(this::isVisible)
                .orElseThrow(() -> new NotFoundException("Image not found"));
    }

    private boolean isVisible(Image image) {
        Property property = image.getProperty();
        // Las fotos sueltas son anteriores a que cada una tuviera propiedad: no hay a quién ocultarlas.
        if (property == null) {
            return true;
        }
        User viewer = obtenerUsuarioActual().orElse(null);
        // «Mis viajes» muestra la portada aunque la propiedad ya no esté publicada.
        return property.isVisibleTo(viewer) || viewer != null
                && reservationRepository.existsByGuestIdAndPropertyId(viewer.getId(), property.getId());
    }

    /**
     * Persiste un obj imagen
     *@param input del MultipartFile de la imagen
     *@return el obj imagen o null si no paso el MultipartFile como parametro
     */
    @Override
    @Transactional
    public Image saveOne(MultipartFile input) throws Exception {
        if (input != null) {
            Image img = new Image();
            applyFile(img, input);

            // Guardar la imagen en la base de datos
            Image savedImage = imageRepository.save(img);

            // Ahora que se ha guardado la imagen y se ha generado su ID, generamos la URL
            savedImage.setUrl(generateImageUrl(savedImage.getId()));

            // Actualizar la imagen con la URL en la base de datos
            return imageRepository.save(savedImage);
        }
        return null;
    }

    /**
     * Persiste una lista de obj imagen
     *@param -input del arreglo de MultipartFile de las imagenes,
     *@return la List de obj imagen o null si no paso el MultipartFile como parametro
     */
    @Override
    @Transactional
    public List<Image> saveMulti(MultipartFile[] input) throws Exception{
        if (input != null) {
            List<Image> images = new ArrayList<>();
            for (MultipartFile imageElem : input) {
                // Un selector de archivos sin elegir nada manda una parte vacía.
                if(!imageElem.isEmpty()){
                    Image img = new Image();
                    applyFile(img, imageElem);
                    img.setPosition(images.size());

                    Image savedImage = imageRepository.save(img);

                    // Configurar la URL para la imagen guardada
                    savedImage.setUrl(generateImageUrl(savedImage.getId()));

                    // Agregar la imagen con URL configurada a la lista
                    images.add(savedImage);
                }
            }
            return images;
        }
        return null;
    }

    /**
     * Actualiza un obj imagen
     *@param -input del MultipartFile de la imagen
     *@param -id id de la imagen a actualizar
     *@return el obj imagen o null si no paso el MultipartFile como parametro
     */
    @Override
    @Transactional
    public Image updateOne(MultipartFile input, String id) throws Exception {
        if (input != null) {
            Image img = new Image();
            if (id != null) {
                img = imageRepository.findById(id).orElse(img);
            }
            applyFile(img, input);
            return imageRepository.save(img);
        }
        return null;
    }

    /**
     * Persiste una lista de obj imagen
     *@param -input del arreglo de MultipartFile de las imagenes,
     *@return la List de obj imagen o null si no paso el MultipartFile como parametro
     */
    @Override
    @Transactional
    public List<Image> filter(List<Image> imageRepo, String[] imageIds) throws Exception{
        for (String imgId : imageIds) {
            Optional<Image> imgRp = imageRepository.findById(imgId);
            if (imgRp.isPresent()) {
                Image img = imgRp.get();
                if(imageRepo.contains(img)){
                    imageRepo.remove(img);
                }
                delete(img.getId());
            }
        }
        return imageRepo;
    }
    
    /**
     * Elimina un obj imagen
     *@param id de la imagen 
     */
    @Override
    @Transactional
    public void delete(String id) throws Exception{
        Optional<Image> img = imageRepository.findById(id);
        if (img.isPresent()) {
            imageRepository.deleteById(id);
        }        
    }

    @Override
    @Transactional
    public void replaceOwned(MultipartFile input, String id) throws Exception {
        Image image = findOwned(id);
        applyFile(image, input);
        imageRepository.save(image);
    }

    // READ_COMMITTED: para bloquear la propiedad hay que leer antes cuál es, y con REPEATABLE READ esa lectura fijaría
    // las fotos que había antes de esperar. Así, el segundo de dos borrados simultáneos ve lo que hizo el primero.
    @Override
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void deleteOwned(String id) throws Exception {
        imageRepository.findPropertyId(id).ifPresent(propertyRepository::findByIdForUpdate);
        Image image = findOwned(id);
        if (imageRepository.countByPropertyId(image.getProperty().getId()) == 1) {
            throw new ConflictException("Una propiedad no puede quedar sin fotos");
        }
        imageRepository.delete(image);
    }

    // Una imagen sin propiedad no tiene dueño: nadie puede modificarla por la API.
    private Image findOwned(String id) throws Exception {
        UserDetails current = obtenerUserDetails();
        boolean isOwnerRole = current.getAuthorities().stream()
                .anyMatch(authority -> Role.OWNER.name().equals(authority.getAuthority()));
        if (!isOwnerRole) {
            throw new ForbiddenException("El usuario no es un OWNER");
        }
        Image image = getOne(id);
        Property property = image.getProperty();
        if (property == null || !property.isOwnedBy(current.getUsername())) {
            throw new ForbiddenException("No tiene permiso para modificar esta imagen");
        }
        return image;
    }

    // Único lugar que copia un archivo subido: el tipo sale del contenido, no de lo que declara el cliente.
    private void applyFile(Image image, MultipartFile input) throws IOException {
        byte[] content = input.getBytes();
        image.setMime(ImageFormat.detect(content, input.getName()).getMime());
        image.setName(input.getOriginalFilename());
        image.setContent(content);
    }

    @Override
    @Transactional(readOnly = true)
    public String getUrl(String id) {
        Image image = getVisible(id);

        String base64EncodedImage = Base64.getEncoder().encodeToString(image.getContent());
        return "data:image/jpeg;base64," + base64EncodedImage;
    }

    // Implementación básica de generateImageUrl (ajústala según tus necesidades)
    @Override
    public String generateImageUrl(String imageId) {
        // Por ejemplo, una URL base de imágenes y concatenación con la ID
        return "blob:http://127.0.0.1:5500/" + imageId;
    }

    @Override
    @Transactional
    public List<Image> updatePropertyImages(Property existingProperty, List<MultipartFile> newImages) throws Exception {
        if (newImages.isEmpty()) {
            return existingProperty.getImages();
        }

        List<Image> replacedImages = new ArrayList<>(existingProperty.getImages());
        List<Image> updatedImages = new ArrayList<>();

        for (MultipartFile newImageFile : newImages) {
            if (newImageFile.isEmpty()) {
                continue;
            }
            // Si una foto guardada tiene el mismo nombre se actualiza y conserva su id. Cada una se usa una sola
            // vez, porque dos archivos nuevos pueden llamarse igual.
            Image sameName = replacedImages.stream()
                    .filter(image -> Objects.equals(image.getName(), newImageFile.getOriginalFilename()))
                    .findFirst()
                    .orElse(null);

            Image updatedImage;
            if (sameName != null) {
                replacedImages.removeIf(image -> image == sameName);
                updatedImage = updateOne(newImageFile, sameName.getId());
            } else {
                updatedImage = saveOne(newImageFile);
                updatedImage.setProperty(existingProperty);
            }
            updatedImage.setPosition(updatedImages.size());
            updatedImages.add(updatedImage);
        }

        imageRepository.deleteAll(replacedImages);
        return updatedImages;
    }

    @Override
    @Transactional
    public List<Image> keepAndAddPropertyImages(Property existingProperty, List<String> keptIds,
            List<MultipartFile> newImages, List<Integer> newPositions) throws Exception {
        Map<String, Image> currentImages = new LinkedHashMap<>();
        existingProperty.getImages().forEach(image -> currentImages.put(image.getId(), image));
        Set<String> kept = new LinkedHashSet<>(keptIds);
        List<Image> images = new ArrayList<>();
        for (String id : kept) {
            Image image = currentImages.remove(id);
            if (image != null) {
                images.add(image);
            }
        }
        if (images.size() != kept.size()) {
            throw new BadRequestException(Map.of("images", "alguna de las fotos que querés conservar ya no está"));
        }

        List<MultipartFile> files = newImages.stream().filter(file -> !file.isEmpty()).toList();
        int total = images.size() + files.size();
        if (total == 0 || total > UploadedImages.MAX_COUNT) {
            throw new BadRequestException(Map.of("images", UploadedImages.MESSAGE));
        }

        List<Integer> positions = newPositions == null
                ? IntStream.range(images.size(), total).boxed().toList()
                : newPositions;
        requireOnePlacePerFile(positions, files.size(), total);

        // De menor a mayor: cada foto nueva encuentra ya ocupados todos los lugares anteriores al suyo.
        Map<Integer, MultipartFile> filesByPosition = new TreeMap<>();
        for (int index = 0; index < files.size(); index++) {
            filesByPosition.put(positions.get(index), files.get(index));
        }
        for (Map.Entry<Integer, MultipartFile> entry : filesByPosition.entrySet()) {
            Image added = saveOne(entry.getValue());
            added.setProperty(existingProperty);
            images.add(entry.getKey(), added);
        }
        for (int position = 0; position < total; position++) {
            images.get(position).setPosition(position);
        }

        imageRepository.deleteAll(currentImages.values());
        return images;
    }

    private static void requireOnePlacePerFile(List<Integer> positions, int files, int total) {
        boolean inRange = positions.stream().allMatch(position -> position != null && position >= 0 && position < total);
        if (positions.size() != files || !inRange || Set.copyOf(positions).size() != files) {
            throw new BadRequestException(Map.of("newImagePositions", "debe dar un lugar distinto a cada foto nueva"));
        }
    }

}
