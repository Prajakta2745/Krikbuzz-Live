package com.krikbuzz.live.config;

import com.krikbuzz.live.entity.Role;
import com.krikbuzz.live.entity.User;
import com.krikbuzz.live.repository.UserRepository;
import com.krikbuzz.live.service.MatchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MatchService matchService;

    @Override
    public void run(String... args) {
        matchService.ensureDemoMatchExists();

        seedUserIfMissing("Stadium Admin", "admin@krikbuzz.live", "Admin@123", Role.ADMIN);
        seedUserIfMissing("Demo Fan", "fan@krikbuzz.live", "Fan@123", Role.FAN);
        seedUserIfMissing("Arjun Mehta", "arjun@krikbuzz.live", "Fan@123", Role.FAN);
        seedUserIfMissing("Meera Nair", "meera@krikbuzz.live", "Fan@123", Role.FAN);
    }

    private void seedUserIfMissing(String name, String email, String rawPassword, Role role) {
        if (!userRepository.existsByEmailIgnoreCase(email)) {
            userRepository.save(User.builder()
                    .name(name)
                    .email(email)
                    .passwordHash(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .build());
            log.info("Seeded {} account: {}", role, email);
        }
    }
}
