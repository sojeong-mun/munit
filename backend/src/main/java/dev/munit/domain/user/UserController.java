package dev.munit.domain.user;

import dev.munit.domain.user.dto.MeResponse;
import dev.munit.domain.user.dto.UpdateMascotNameRequest;
import dev.munit.security.AuthPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public MeResponse getMe(@AuthenticationPrincipal AuthPrincipal principal) {
        return userService.getMe(principal.userId());
    }

    @PatchMapping("/me")
    public MeResponse updateMascotName(@AuthenticationPrincipal AuthPrincipal principal,
                                       @Valid @RequestBody UpdateMascotNameRequest request) {
        return userService.updateMascotName(principal.userId(), request.mascotName());
    }
}
