package com.restaurant.app.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerHistoryResponse {
    private CustomerResponse customer;
    private List<BillResponse> bills;
    private List<PointTransactionResponse> pointTransactions;
    private List<ReservationResponse> reservations;
}
