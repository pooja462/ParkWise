
package com.example.traffic_management_system.auth.controller;

import com.example.traffic_management_system.auth.Dto.*;
import com.example.traffic_management_system.auth.Service.AuthService;
import com.example.traffic_management_system.entity.User;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;


import java.util.List;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/officers")
    public ResponseEntity<List<User>> getAllOfficers() {
        List<User> officers = authService.getAllOfficers();
        return ResponseEntity.ok(officers);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refreshToken(
            @RequestBody RefreshTokenRequest request) {
        LoginResponse response =
                authService.refreshAccessToken(request.getRefreshToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/officers")
    public ResponseEntity<OfficerCreateResponse> createOfficer(
            @RequestBody OfficerCreateRequest request) {
        OfficerCreateResponse response =
                authService.createOfficer(request);
        return ResponseEntity.ok(response);
    }

    // Forgot Password - OTP email bhejna
    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @RequestBody ForgotPasswordRequest request) {
        String response =
                authService.forgotPassword(request.getUserEmail());
        return ResponseEntity.ok(response);
    }

    // Reset Password - OTP verify karke password update karna
    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(
            @RequestBody ResetPasswordRequest request) {
        String response = authService.resetPassword(
                request.getUserEmail(),
                request.getOtp(),
                request.getNewPassword()
        );
        return ResponseEntity.ok(response);
    }
}
