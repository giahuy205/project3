package com.restaurant.app.service;

import com.restaurant.app.dto.response.ReportSummaryResponse;
import com.restaurant.app.entity.Bill;
import com.restaurant.app.entity.Order;
import com.restaurant.app.entity.OrderItem;
import com.restaurant.app.entity.enums.KitchenStatus;
import com.restaurant.app.entity.enums.PaymentMethod;
import com.restaurant.app.repository.BillRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final BillRepository billRepository;

    @Transactional(readOnly = true)
    public ReportSummaryResponse getSummary(LocalDate fromDate, LocalDate toDate) {
        LocalDate end = toDate != null ? toDate : LocalDate.now();
        LocalDate start = fromDate != null ? fromDate : end.minusDays(6);
        if (start.isAfter(end)) {
            LocalDate tmp = start;
            start = end;
            end = tmp;
        }

        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime startDt = start.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime endDt = end.plusDays(1).atStartOfDay(zone).minusNanos(1).toOffsetDateTime();

        List<Bill> bills = billRepository.findByCreatedAtBetweenOrderByCreatedAtAsc(startDt, endDt);

        BigDecimal totalRevenue = BigDecimal.ZERO;
        long totalBills = bills.size();
        long totalGuests = 0;

        Map<LocalDate, BigDecimal> dailyRevMap = new LinkedHashMap<>();
        Map<LocalDate, Long> dailyCountMap = new LinkedHashMap<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            dailyRevMap.put(d, BigDecimal.ZERO);
            dailyCountMap.put(d, 0L);
        }

        Map<Long, DishAgg> dishAggMap = new HashMap<>();
        Map<PaymentMethod, PaymentAgg> paymentAggMap = new EnumMap<>(PaymentMethod.class);

        for (Bill bill : bills) {
            BigDecimal finalAmt = bill.getFinalAmount() != null ? bill.getFinalAmount() : BigDecimal.ZERO;
            totalRevenue = totalRevenue.add(finalAmt);

            if (bill.getCreatedAt() != null) {
                LocalDate bDate = bill.getCreatedAt().atZoneSameInstant(zone).toLocalDate();
                dailyRevMap.merge(bDate, finalAmt, BigDecimal::add);
                dailyCountMap.merge(bDate, 1L, Long::sum);
            }

            PaymentMethod pm = bill.getPaymentMethod() != null ? bill.getPaymentMethod() : PaymentMethod.CASH;
            PaymentAgg pAgg = paymentAggMap.computeIfAbsent(pm, k -> new PaymentAgg());
            pAgg.count++;
            pAgg.amount = pAgg.amount.add(finalAmt);

            Order order = bill.getOrder();
            if (order != null) {
                int guests = (order.getTable() != null && order.getTable().getCapacity() != null)
                        ? order.getTable().getCapacity()
                        : 2;
                totalGuests += guests;

                if (order.getItems() != null) {
                    for (OrderItem item : order.getItems()) {
                        if (item.getKitchenStatus() == KitchenStatus.CANCELLED || item.getDish() == null) {
                            continue;
                        }
                        Long dishId = item.getDish().getId();
                        DishAgg dAgg = dishAggMap.computeIfAbsent(dishId, k -> new DishAgg(
                                dishId,
                                item.getDish().getName(),
                                item.getDish().getCategory() != null ? item.getDish().getCategory().getName() : "Khác"
                        ));
                        int qty = item.getQuantity() != null ? item.getQuantity() : 0;
                        BigDecimal unitPrice = item.getPriceAtOrder() != null ? item.getPriceAtOrder() : BigDecimal.ZERO;
                        dAgg.quantity += qty;
                        dAgg.revenue = dAgg.revenue.add(unitPrice.multiply(BigDecimal.valueOf(qty)));
                    }
                }
            }
        }

        BigDecimal avgBill = totalBills > 0
                ? totalRevenue.divide(BigDecimal.valueOf(totalBills), 0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        DateTimeFormatter labelFmt = DateTimeFormatter.ofPattern("dd/MM");
        List<ReportSummaryResponse.DailyRevenueItem> dailyList = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : dailyRevMap.entrySet()) {
            LocalDate d = entry.getKey();
            dailyList.add(ReportSummaryResponse.DailyRevenueItem.builder()
                    .date(d.toString())
                    .label(d.format(labelFmt))
                    .revenue(entry.getValue())
                    .billCount(dailyCountMap.getOrDefault(d, 0L))
                    .build());
        }

        List<ReportSummaryResponse.TopDishItem> topDishes = dishAggMap.values().stream()
                .sorted((a, b) -> Long.compare(b.quantity, a.quantity))
                .limit(10)
                .map(d -> ReportSummaryResponse.TopDishItem.builder()
                        .dishId(d.dishId)
                        .dishName(d.dishName)
                        .categoryName(d.categoryName)
                        .quantity(d.quantity)
                        .revenue(d.revenue)
                        .build())
                .toList();

        List<ReportSummaryResponse.PaymentBreakdownItem> paymentList = new ArrayList<>();
        for (Map.Entry<PaymentMethod, PaymentAgg> entry : paymentAggMap.entrySet()) {
            PaymentMethod method = entry.getKey();
            PaymentAgg agg = entry.getValue();
            double pct = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                    ? agg.amount.multiply(BigDecimal.valueOf(100))
                        .divide(totalRevenue, 1, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
            paymentList.add(ReportSummaryResponse.PaymentBreakdownItem.builder()
                    .method(method.name())
                    .label(getPaymentLabel(method))
                    .count(agg.count)
                    .amount(agg.amount)
                    .percentage(pct)
                    .build());
        }
        paymentList.sort((a, b) -> b.getAmount().compareTo(a.getAmount()));

        return ReportSummaryResponse.builder()
                .fromDate(start.toString())
                .toDate(end.toString())
                .totalRevenue(totalRevenue)
                .totalBills(totalBills)
                .averageBillValue(avgBill)
                .totalGuests(totalGuests)
                .dailyRevenue(dailyList)
                .topDishes(topDishes)
                .paymentBreakdown(paymentList)
                .build();
    }

    private String getPaymentLabel(PaymentMethod method) {
        return switch (method) {
            case CASH -> "Tiền mặt";
            case TRANSFER -> "Chuyển khoản / QR";
            case POS -> "Quẹt thẻ (POS)";
        };
    }

    private static class DishAgg {
        final Long dishId;
        final String dishName;
        final String categoryName;
        long quantity = 0;
        BigDecimal revenue = BigDecimal.ZERO;

        DishAgg(Long dishId, String dishName, String categoryName) {
            this.dishId = dishId;
            this.dishName = dishName;
            this.categoryName = categoryName;
        }
    }

    private static class PaymentAgg {
        long count = 0;
        BigDecimal amount = BigDecimal.ZERO;
    }
}
