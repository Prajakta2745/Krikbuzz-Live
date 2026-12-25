package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.auth.AuthResponse;
import com.krikbuzz.live.dto.auth.LoginRequest;
import com.krikbuzz.live.dto.auth.SignupRequest;
import com.krikbuzz.live.dto.auth.UserDto;

public interface AuthService {
    AuthResponse signup(SignupRequest request);
    AuthResponse login(LoginRequest request);
    UserDto getCurrentUser(String userId);
}
