
package com.clonair.back.user;

import com.clonair.back.common.error.ForbiddenException;
import com.clonair.back.common.error.NotFoundException;
import com.clonair.back.property.Property;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import static com.clonair.back.security.utils.Utils.obtenerUsuarioActual;

@Service
@RequiredArgsConstructor
public class UserServiceImp implements UserService {

    private final UserRepository userRepository;

    @Override
    public UserResponse getByUsername(String username, String token) throws Exception{
        return mapUserToResponse(requireReadable(findByUsername(username)));
    }

    @Override
    public User findById(String id) {
        return userRepository.findById(id).orElse(null);
    }

    @Override
    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    @Override
    public UserResponse getOne(String id, String token) throws Exception {
        return mapUserToResponse(requireReadable(userRepository.findById(id)));
    }

    @Override
    public List<UserResponse> getAll(String token) throws Exception {
        List<User> users = userRepository.findAll();
        return users.stream()
                .map(this::mapUserToResponse)
                .toList();
    }

    /** Reemplaza los datos del perfil propio. Ni ADMIN edita los ajenos, existan o no. */
    @Override
    public UserResponse update(String id, UserRequest request) {
        obtenerUsuarioActual()
                .filter(current -> current.getId().equals(id))
                .orElseThrow(() -> new ForbiddenException("No tiene permiso para editar este perfil"));
        User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));

        user.setFirstname(request.firstname());
        user.setLastname(request.lastname());
        user.setCountry(request.country());
        user.setContact(request.contact());
        user.setDescription(request.description());

        return mapUserToResponse(userRepository.save(user));
    }

    @Override
    public void delete(String id, String token) throws Exception {
        User user = findById(id);
        if (user != null) {
            // Realizar aquí cualquier validación adicional necesaria antes de permitir la eliminación del usuario.
            // Por ejemplo, verificar si el usuario tiene permiso para realizar esta acción, tal vez a través del token proporcionado.

            // Si se completan las validaciones, proceder con la eliminación.
            userRepository.deleteById(id);
        } else {
            throw new NotFoundException("User not found");
        }
    }

    /** Cada usuario lee solo su propio perfil; ADMIN, todos. */
    private User requireReadable(Optional<User> requested) {
        User user = requested.orElseThrow(() -> new NotFoundException("User not found"));
        return obtenerUsuarioActual()
                .filter(current -> current.getRole() == Role.ADMIN || current.getId().equals(user.getId()))
                .map(current -> user)
                .orElseThrow(() -> new ForbiddenException("No tiene permiso para ver este perfil"));
    }

    private UserResponse mapUserToResponse(User user) {
        List<String> propertyIds = user.getProperties().stream()
                .map(Property::getId)
                .collect(Collectors.toList());

        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getFirstname(),
                user.getLastname(),
                user.getCountry(),
                user.getRole(),
                propertyIds,
                user.getContact(),
                user.getDescription()
        );
    }

}
