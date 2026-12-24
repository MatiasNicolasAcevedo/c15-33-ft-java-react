
package com.clonair.back.property;

import java.util.List;

public interface PropertyService {
    
    public PropertyResponse getOne(String id) throws Exception;

    /** La propiedad si quien la pide puede verla; si no, NotFoundException. */
    Property findVisible(String id);

    public List<PropertyResponse> getAll() throws Exception;

    public List<PropertyResponse> getByUser(String id) throws Exception;

    /** Publica la propiedad y la devuelve como quedó guardada. */
    public PropertyResponse save(String token, PropertyRequest request) throws Exception;
    
    public void update(String id,String token, PropertyRequest request) throws Exception;

    public List<PropertyResponse> filtered(String category) throws Exception;
    
    public void delete(String id, String token) throws Exception;
    
}
