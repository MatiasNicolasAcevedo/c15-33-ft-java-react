
package com.clonair.back.property;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.clonair.back.user.User;

@Repository
public interface PropertyRepository extends JpaRepository<Property,String> {
    
    public List<Property> findByCategory(Category category);
    public List<Property> findByUser(User user);

    /** Bloquea la fila hasta el fin de la transacción: las reservas y las ediciones de una propiedad van de a una. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Property p where p.id = :id")
    Optional<Property> findByIdForUpdate(String id);
    
}
