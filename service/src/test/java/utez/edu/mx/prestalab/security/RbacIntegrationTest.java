package utez.edu.mx.prestalab.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class RbacIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void healthEsPublico() throws Exception {
        mvc.perform(get("/health")).andExpect(status().isOk());
    }

    @Test
    void sinTokenResponde401() throws Exception {
        mvc.perform(get("/loans")).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenFalsoResponde401() throws Exception {
        mvc.perform(get("/equipment").header("Authorization", "Bearer token.falso.123")).andExpect(status().isUnauthorized());
    }

    @Test
    void loginConContrasenaIncorrectaResponde401() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@prestalab.mx\",\"password\":\"incorrecta1\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginConCorreoInvalidoResponde400() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"no-es-correo\",\"password\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void alumnoNoPuedeVerUsuarios() throws Exception {
        mvc.perform(get("/users").header("Authorization", bearer("alumno@prestalab.mx", "Alumno123!")))
                .andExpect(status().isForbidden());
    }

    @Test
    void alumnoNoPuedeCrearEquipos() throws Exception {
        mvc.perform(post("/equipment").header("Authorization", bearer("alumno@prestalab.mx", "Alumno123!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"X\",\"category\":\"OTRO\",\"serial\":\"X-1\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void encargadoVeSolicitudesPeroNoUsuarios() throws Exception {
        String token = bearer("encargado@prestalab.mx", "Encargado123!");
        mvc.perform(get("/loans").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/users").header("Authorization", token)).andExpect(status().isForbidden());
    }

    @Test
    void encargadoNoPuedeSolicitarPrestamos() throws Exception {
        mvc.perform(post("/loans").header("Authorization", bearer("encargado@prestalab.mx", "Encargado123!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"equipmentId\":1,\"startDate\":\"2030-01-01\",\"dueDate\":\"2030-01-02\",\"reason\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminVeUsuariosYLaboratorios() throws Exception {
        String token = bearer("admin@prestalab.mx", "Admin123!");
        mvc.perform(get("/users").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/laboratories").header("Authorization", token)).andExpect(status().isOk());
    }

    @Test
    void noSeAceptanContrasenasDebiles() throws Exception {
        mvc.perform(post("/users").header("Authorization", bearer("admin@prestalab.mx", "Admin123!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ana\",\"email\":\"ana@prestalab.mx\",\"password\":\"12345678\",\"role\":\"ALUMNO\"}"))
                .andExpect(status().isBadRequest());
    }

    private String bearer(String email, String password) throws Exception {
        String body = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + body.replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");
    }
}
