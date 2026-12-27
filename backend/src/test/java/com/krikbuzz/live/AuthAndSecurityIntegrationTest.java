package com.krikbuzz.live;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void signupNeverTrustsAdminRoleAndReturnsJwt() throws Exception {
        String body = """
                {
                  "name": "Sneaky User",
                  "email": "sneaky@test.local",
                  "password": "Password123",
                  "role": "ADMIN"
                }
                """;
        MvcResult result = mockMvc.perform(post("/api/auth/signup")
        .contentType(MediaType.APPLICATION_JSON)
        .content(body))
    .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print())
    .andExpect(status().isCreated())
    .andExpect(jsonPath("$.token").isNotEmpty())
    .andExpect(jsonPath("$.user.role").value("FAN"))
    .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        String fanToken = json.get("token").asText();

        // FAN must receive 403 Forbidden on admin-only simulate endpoint
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + fanToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void protectedEndpointRejectsMissingAndInvalidJwt() throws Exception {
        mockMvc.perform(post("/api/matches/demo/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Hello!\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer invalid.jwt.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Hello!\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void seededAdminCanTriggerManualSimulation() throws Exception {
        String loginBody = """
                {
                  "email": "admin@krikbuzz.live",
                  "password": "Admin@123"
                }
                """;
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        String adminToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("token").asText();
        assertThat(adminToken).isNotBlank();

        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"count\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.generatedCount").value(2))
                .andExpect(jsonPath("$.balls.length()").value(2));
    }
}
