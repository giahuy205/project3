package com.restaurant.app.controller;

import com.restaurant.app.dto.request.ChangePinRequest;
import com.restaurant.app.dto.response.ApiResponse;
import com.restaurant.app.dto.response.CustomerHistoryResponse;
import com.restaurant.app.dto.response.CustomerResponse;
import com.restaurant.app.dto.response.ReservationResponse;
import com.restaurant.app.service.CustomerService;
import com.restaurant.app.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/customer-portal")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
@Tag(name = "Customer Portal", description = "APIs Cổng Khách hàng (Xem lịch sử giao dịch, điểm thưởng, đặt bàn, đổi PIN)")
public class CustomerPortalController {

    private final CustomerService customerService;
    private final ReservationService reservationService;

    @GetMapping("/me")
    @Operation(summary = "Lấy thông tin thành viên hiện tại")
    public ResponseEntity<ApiResponse<CustomerResponse>> getProfile(Authentication authentication) {
        String phone = authentication.getName();
        return ResponseEntity.ok(ApiResponse.ok(customerService.getCustomerByPhone(phone)));
    }

    @GetMapping("/history")
    @Operation(summary = "Lấy toàn bộ lịch sử hóa đơn, lịch sử cộng/trừ điểm và lịch đặt bàn của khách")
    public ResponseEntity<ApiResponse<CustomerHistoryResponse>> getHistory(Authentication authentication) {
        String phone = authentication.getName();
        return ResponseEntity.ok(ApiResponse.ok(customerService.getCustomerHistory(phone)));
    }

    @PutMapping("/change-pin")
    @Operation(summary = "Khách hàng tự đổi mã PIN")
    public ResponseEntity<ApiResponse<Void>> changePin(
            Authentication authentication,
            @Valid @RequestBody ChangePinRequest request) {
        String phone = authentication.getName();
        customerService.changePin(phone, request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi mã PIN thành công!", null));
    }

    @PostMapping("/reservations/{id}/cancel")
    @Operation(summary = "Khách hàng tự hủy lịch đặt bàn của mình")
    public ResponseEntity<ApiResponse<ReservationResponse>> cancelMyReservation(
            Authentication authentication,
            @PathVariable Long id,
            @RequestParam(required = false) String reason) {
        String phone = authentication.getName();
        return ResponseEntity.ok(ApiResponse.ok("Đã hủy lịch đặt bàn!", reservationService.cancelCustomerReservation(id, phone, reason)));
    }
}
