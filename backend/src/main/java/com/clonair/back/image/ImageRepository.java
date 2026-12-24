
package com.clonair.back.image;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface ImageRepository extends JpaRepository<Image, String> {

    /** Solo los ids, en el mismo orden que Property.images: cargar las imágenes traería también su contenido. */
    @Query("""
            select i.property.id as propertyId, i.id as imageId from Image i
            where i.property.id in :propertyIds order by i.position asc nulls last, i.id""")
    List<PropertyImageId> findIdsByProperties(Collection<String> propertyIds);

    /** Solo el id: así no se carga el contenido de la imagen. */
    @Query("select i.property.id from Image i where i.id = :id")
    Optional<String> findPropertyId(String id);

    long countByPropertyId(String propertyId);

    interface PropertyImageId {
        String getPropertyId();
        String getImageId();
    }

}
