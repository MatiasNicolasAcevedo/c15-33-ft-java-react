
package com.clonair.back.property;
import com.clonair.back.location.Location;

import java.util.List;

public record PropertyResponse(
        String id,
        String title,
        String hostName, // Nombre visible del anfitrión; el username es su mail y no se publica.
        Category category,
        SubCategory subCategory,
        String description,
        double value,
        boolean active,
        List<String> imageUrls,
        Location location,
        int bathroom,
        int bed,
        int bedroom
        ){}
