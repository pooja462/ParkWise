
package com.example.traffic_management_system.auth.Service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class EmailService {

    @Value("${BREVO_API_KEY}")
    private String apiKey;

    @Value("${BREVO_FROM_EMAIL}")
    private String senderEmail;

    private final RestTemplate restTemplate = new RestTemplate();

    public void sendResetOtp(String recipientEmail, String otp) {

        HttpHeaders headers = new HttpHeaders();
        headers.set("api-key", apiKey);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));

        Map<String, Object> sender = new HashMap<>();
        sender.put("name", "ParkWise");
        sender.put("email", senderEmail);

        Map<String, String> recipient = new HashMap<>();
        recipient.put("email", recipientEmail);

        Map<String, Object> body = new HashMap<>();
        body.put("sender", sender);
        body.put("to", Collections.singletonList(recipient));
        body.put("subject", "ParkWise - Password Reset OTP");
        body.put("textContent",
                "Your ParkWise password reset OTP is: " + otp +
                        "\nThis OTP is valid for 5 minutes. Do not share it.");

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(body, headers);

        restTemplate.postForEntity(
                "https://api.brevo.com/v3/smtp/email",
                request,
                String.class
        );
    }
}
