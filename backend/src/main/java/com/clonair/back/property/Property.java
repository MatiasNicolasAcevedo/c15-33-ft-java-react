
package com.clonair.back.property;

import com.clonair.back.image.Image;
import com.clonair.back.location.Location;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import jakarta.persistence.*;
import java.util.List;
import lombok.Data;
import org.hibernate.annotations.Cascade;
import org.hibernate.annotations.CascadeType;
import org.hibernate.annotations.GenericGenerator;

@Data
@Entity
public class Property {
    
    @Id
    @GeneratedValue (generator= "uuid")
    @GenericGenerator (name= "uuid", strategy = "uuid2")
    @Column(name = "id", updatable = false, nullable = false)
    private String id;

    private String title;

    @Enumerated(EnumType.STRING)
    private Category category;

    @Enumerated(EnumType.STRING)
    private SubCategory subCategory;

    private String description;

    private double value;

    private boolean active;

    // Sin cascada: borrar o guardar una propiedad nunca debe tocar la cuenta del dueño.
    @ManyToOne
    private User user;

    @OneToOne
    @Cascade(value = CascadeType.ALL)
    private Location location;

    // La primera es la portada. Las fotos sin posición quedan al final; el id las deja siempre en el mismo orden.
    @OneToMany(mappedBy = "property")
    @OrderBy("position ASC NULLS LAST, id ASC")
    @Cascade(value = CascadeType.ALL)
    private List<Image> images;

    private int bathroom;

    private int bed;

    private int bedroom;

    @ElementCollection
    @Enumerated(EnumType.STRING)
    private List<ServiceType> serviceTypes;

    /** Las inactivas solo las ven su dueño y un ADMIN. {@code viewer} es null si no hay sesión. */
    public boolean isVisibleTo(User viewer) {
        return active || viewer != null
                && (viewer.getRole() == Role.ADMIN || user != null && viewer.getId().equals(user.getId()));
    }

}
