
package com.clonair.back.location;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Data;
import org.hibernate.annotations.UuidGenerator;

@Data
@Entity
public class Location {

    @Id
    @UuidGenerator
    private String id;

    private String country;
    private String city;
    
}
