package com.restaurant.app.service;

import com.restaurant.app.dto.request.ChangePinRequest;
import com.restaurant.app.dto.request.CustomerLoginRequest;
import com.restaurant.app.dto.request.CustomerRegisterRequest;
import com.restaurant.app.dto.request.CustomerRequest;
import com.restaurant.app.dto.response.*;
import com.restaurant.app.entity.Customer;
import com.restaurant.app.entity.PointTransaction;
import com.restaurant.app.repository.CustomerRepository;
import com.restaurant.app.repository.PointTransactionRepository;
import com.restaurant.app.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private static final String DEFAULT_PIN = "000000";

    private final CustomerRepository customerRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final BillService billService;
    private final ReservationService reservationService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerByPhone(String phone) {
        Customer customer = customerRepository.findByPhone(phone)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng với số điện thoại: " + phone));
        return mapToCustomerResponse(customer);
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng với ID: " + id));
        return mapToCustomerResponse(customer);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> searchCustomers(String keyword) {
        return customerRepository.findByFullNameContainingIgnoreCaseOrPhoneContaining(keyword, keyword)
                .stream()
                .map(this::mapToCustomerResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public CustomerResponse createOrUpdateCustomer(CustomerRequest request) {
        Optional<Customer> existing = customerRepository.findByPhone(request.getPhone());

        Customer customer;
        if (existing.isPresent()) {
            customer = existing.get();
            customer.setFullName(request.getFullName());
            if (request.getEmail() != null) {
                customer.setEmail(request.getEmail());
            }
            if (customer.getPinHash() == null || customer.getPinHash().isBlank()) {
                customer.setPinHash(passwordEncoder.encode(DEFAULT_PIN));
            }
        } else {
            customer = Customer.builder()
                    .phone(request.getPhone())
                    .fullName(request.getFullName())
                    .email(request.getEmail())
                    .points(0)
                    .totalSpent(BigDecimal.ZERO)
                    .pinHash(passwordEncoder.encode(DEFAULT_PIN))
                    .isActive(true)
                    .build();
        }

        Customer saved = customerRepository.save(customer);
        return mapToCustomerResponse(saved);
    }

    @Transactional
    public CustomerResponse toggleActive(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng với ID: " + id));
        customer.setIsActive(!Boolean.TRUE.equals(customer.getIsActive()));
        Customer saved = customerRepository.save(customer);
        return mapToCustomerResponse(saved);
    }

    @Transactional
    public CustomerAuthResponse registerCustomer(CustomerRegisterRequest request) {
        String phone = request.getPhone().trim();
        Optional<Customer> existingOpt = customerRepository.findByPhone(phone);

        if (existingOpt.isPresent()) {
            throw new IllegalStateException("Số điện thoại này đã có trên hệ thống! Vui lòng đăng nhập (Mã PIN mặc định là 000000 nếu nhân viên đã tạo giúp bạn tại quầy).");
        }

        Customer customer = Customer.builder()
                .phone(phone)
                .fullName(request.getFullName().trim())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .points(0)
                .totalSpent(BigDecimal.ZERO)
                .pinHash(passwordEncoder.encode(request.getPin()))
                .isActive(true)
                .build();

        Customer saved = customerRepository.save(customer);
        String token = jwtUtils.generateCustomerJwtToken(saved.getId(), saved.getPhone(), saved.getFullName());

        return CustomerAuthResponse.builder()
                .token(token)
                .customer(mapToCustomerResponse(saved))
                .build();
    }

    @Transactional
    public CustomerAuthResponse loginCustomer(CustomerLoginRequest request) {
        String phone = request.getPhone().trim();
        Customer customer = customerRepository.findByPhone(phone)
                .orElseThrow(() -> new IllegalArgumentException("Số điện thoại chưa được đăng ký thành viên!"));

        if (!Boolean.TRUE.equals(customer.getIsActive())) {
            throw new IllegalStateException("Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ nhân viên nhà hàng!");
        }

        boolean pinMatched;
        if (customer.getPinHash() == null || customer.getPinHash().isBlank()) {
            pinMatched = DEFAULT_PIN.equals(request.getPin());
            if (pinMatched) {
                customer.setPinHash(passwordEncoder.encode(DEFAULT_PIN));
                customer = customerRepository.save(customer);
            }
        } else {
            pinMatched = passwordEncoder.matches(request.getPin(), customer.getPinHash());
        }

        if (!pinMatched) {
            throw new IllegalArgumentException("Mã PIN không chính xác!");
        }

        String token = jwtUtils.generateCustomerJwtToken(customer.getId(), customer.getPhone(), customer.getFullName());
        return CustomerAuthResponse.builder()
                .token(token)
                .customer(mapToCustomerResponse(customer))
                .build();
    }

    @Transactional
    public void changePin(String phone, ChangePinRequest request) {
        Customer customer = customerRepository.findByPhone(phone)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản khách hàng!"));

        boolean oldMatches = (customer.getPinHash() == null || customer.getPinHash().isBlank())
                ? DEFAULT_PIN.equals(request.getOldPin())
                : passwordEncoder.matches(request.getOldPin(), customer.getPinHash());

        if (!oldMatches) {
            throw new IllegalArgumentException("Mã PIN hiện tại không đúng!");
        }

        customer.setPinHash(passwordEncoder.encode(request.getNewPin()));
        customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public CustomerHistoryResponse getCustomerHistory(String phone) {
        Customer customer = customerRepository.findByPhone(phone)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản khách hàng!"));

        List<BillResponse> bills = billService.getBillsByCustomerId(customer.getId());
        List<PointTransactionResponse> pointTx = pointTransactionRepository
                .findByCustomerIdOrderByCreatedAtDesc(customer.getId())
                .stream()
                .map(this::mapPointTx)
                .collect(Collectors.toList());
        List<ReservationResponse> reservations = reservationService.getReservationsByPhone(phone);

        return CustomerHistoryResponse.builder()
                .customer(mapToCustomerResponse(customer))
                .bills(bills)
                .pointTransactions(pointTx)
                .reservations(reservations)
                .build();
    }

    private PointTransactionResponse mapPointTx(PointTransaction tx) {
        return PointTransactionResponse.builder()
                .id(tx.getId())
                .orderId(tx.getOrder() != null ? tx.getOrder().getId() : null)
                .pointsChange(tx.getPointsChange())
                .type(tx.getType())
                .description(tx.getDescription())
                .createdAt(tx.getCreatedAt())
                .build();
    }

    private CustomerResponse mapToCustomerResponse(Customer customer) {
        return CustomerResponse.builder()
                .id(customer.getId())
                .phone(customer.getPhone())
                .fullName(customer.getFullName())
                .email(customer.getEmail())
                .points(customer.getPoints())
                .totalSpent(customer.getTotalSpent())
                .isActive(customer.getIsActive() != null ? customer.getIsActive() : true)
                .createdAt(customer.getCreatedAt())
                .build();
    }
}
