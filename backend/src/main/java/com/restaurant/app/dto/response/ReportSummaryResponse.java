package com.restaurant.app.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportSummaryResponse {

    private String fromDate;
    private String toDate;

    private BigDecimal totalRevenue;
    private Long totalBills;
    private BigDecimal averageBillValue;
    private Long totalGuests;

    private List<DailyRevenueItem> dailyRevenue;
    private List<TopDishItem> topDishes;
    private List<PaymentBreakdownItem> paymentBreakdown;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DailyRevenueItem {
        private String date;
        private String label;
        private BigDecimal revenue;
        private Long billCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TopDishItem {
        private Long dishId;
        private String dishName;
        private String categoryName;
        private Long quantity;
        private BigDecimal revenue;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentBreakdownItem {
        private String method;
        private String label;
        private Long count;
        private BigDecimal amount;
        private Double percentage;
    }
}
