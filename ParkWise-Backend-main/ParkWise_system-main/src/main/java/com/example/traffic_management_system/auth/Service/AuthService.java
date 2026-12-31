
package com.example.traffic_management_system.auth.Service;

import com.example.traffic_management_system.auth.Dto.LoginRequest;
import com.example.traffic_management_system.auth.Dto.LoginResponse;
import com.example.traffic_management_system.auth.Dto.OfficerCreateRequest;
import com.example.traffic_management_system.auth.Dto.OfficerCreateResponse;
import com.example.traffic_management_system.entity.Role;
import com.example.traffic_management_system.entity.User;
import com.example.traffic_management_system.respository.UserRepository;
import com.example.traffic_management_system.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;

    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            EmailService emailService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
    }

    public List<User> getAllOfficers() {
        return userRepository.findByRole(Role.TRAFFIC_OFFICER);
    }

    // LOGIN
    public LoginResponse login(LoginRequest request) {

        if (request == null) {
            throw new RuntimeException("Login data required");
        }

        if (request.getUserEmail() == null ||
                request.getUserEmail().isBlank()) {
            throw new RuntimeException("Email required");
        }

        if (request.getUserPassword() == null ||
                request.getUserPassword().isBlank()) {
            throw new RuntimeException("Password required");
        }

        User user = userRepository
                .findByUserEmail(request.getUserEmail())
                .orElseThrow(() ->
                        new RuntimeException("Invalid email or password"));

        if (!passwordEncoder.matches(
                request.getUserPassword(),
                user.getUserPassword()
        )) {
            throw new RuntimeException("Invalid email or password");
        }

        if (user.getRole() == Role.TRAFFIC_OFFICER) {

            if (!user.isOfficerActivated()) {
                throw new RuntimeException(
                        "Traffic officer account is not activated");
            }

            if (request.getOfficerCode() == null ||
                    request.getOfficerCode().isBlank()) {
                throw new RuntimeException("Officer code required");
            }

            if (user.getOfficerActivationCode() == null ||
                    !passwordEncoder.matches(
                            request.getOfficerCode(),
                            user.getOfficerActivationCode()
                    )) {
                throw new RuntimeException("Invalid officer code");
            }
        }

        String token = jwtService.generateToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        LoginResponse response = new LoginResponse();
        response.setRefreshToken(refreshToken);
        response.setMessage("Successfully logged in");
        response.setToken(token);

        return response;
    }

    // REFRESH TOKEN
    public LoginResponse refreshAccessToken(String refreshToken) {

        if (refreshToken == null ||
                !jwtService.validateRefreshToken(refreshToken)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired refresh token"
            );
        }

        Long userId = Long.parseLong(
                jwtService.extractUserId(refreshToken)
        );

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "User not found"
                        )
                );

        String newAccessToken = jwtService.generateToken(user);

        LoginResponse response = new LoginResponse();
        response.setMessage("Token refreshed successfully");
        response.setToken(newAccessToken);

        return response;
    }

    // CREATE TRAFFIC OFFICER
    public OfficerCreateResponse createOfficer(
            OfficerCreateRequest request
    ) {

        if (request == null) {
            throw new RuntimeException("Officer data required");
        }

        if (request.getUserName() == null ||
                request.getUserName().isBlank()) {
            throw new RuntimeException("Officer name required");
        }

        if (request.getUserEmail() == null ||
                request.getUserEmail().isBlank()) {
            throw new RuntimeException("Officer email required");
        }

        if (request.getUserPassword() == null ||
                request.getUserPassword().isBlank()) {
            throw new RuntimeException("Officer password required");
        }

        if (userRepository.existsByUserEmail(
                request.getUserEmail()
        )) {
            throw new RuntimeException("Email already registered");
        }

        String officerCode = generateOfficerCode();

        User officer = new User();

        officer.setUserName(request.getUserName());
        officer.setUserEmail(request.getUserEmail());

        officer.setUserPassword(
                passwordEncoder.encode(request.getUserPassword())
        );

        officer.setRole(Role.TRAFFIC_OFFICER);
        officer.setOfficerActivated(true);

        officer.setOfficerActivationCode(
                passwordEncoder.encode(officerCode)
        );

        userRepository.save(officer);

        return new OfficerCreateResponse(
                "Traffic officer created successfully",
                officer.getUserEmail(),
                officerCode
        );
    }

    // FORGOT PASSWORD: SEND OTP
    public String forgotPassword(String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required"
            );
        }

        String userEmail = email.trim();

        User user = userRepository.findByUserEmail(userEmail)
                .orElse(null);

        // Same response whether account exists or not
        if (user == null) {
            return "If the email is registered, a reset OTP will be sent.";
        }

        String otp = String.format(
                "%06d",
                secureRandom.nextInt(1000000)
        );

        user.setResetOtpHash(passwordEncoder.encode(otp));
        user.setResetOtpExpiry(LocalDateTime.now().plusMinutes(5));

        userRepository.save(user);

        try {
            emailService.sendResetOtp(userEmail, otp);
        }catch (Exception e) {

        System.err.println("EMAIL SENDING FAILED:");
        e.printStackTrace();

        user.setResetOtpHash(null);
        user.setResetOtpExpiry(null);
        userRepository.save(user);

        throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Unable to send reset email. Please try again later."
        );
    }
        return "If the email is registered, a reset OTP will be sent.";
    }

    // RESET PASSWORD: VERIFY OTP AND UPDATE PASSWORD
    public String resetPassword(
            String email,
            String otp,
            String newPassword
    ) {

        if (email == null || email.isBlank() ||
                otp == null || otp.isBlank() ||
                newPassword == null || newPassword.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email, OTP and new password are required"
            );
        }

        if (newPassword.length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters"
            );
        }

        User user = userRepository.findByUserEmail(email.trim())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Invalid or expired OTP"
                        )
                );

        if (user.getResetOtpHash() == null ||
                user.getResetOtpExpiry() == null ||
                LocalDateTime.now().isAfter(user.getResetOtpExpiry()) ||
                !passwordEncoder.matches(
                        otp,
                        user.getResetOtpHash()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or expired OTP"
            );
        }

        user.setUserPassword(
                passwordEncoder.encode(newPassword)
        );

        // OTP can only be used once
        user.setResetOtpHash(null);
        user.setResetOtpExpiry(null);

        userRepository.save(user);

        return "Password reset successfully";
    }

    private String generateOfficerCode() {

        int code = 100000 + secureRandom.nextInt(900000);

        return String.valueOf(code);
    }
}
