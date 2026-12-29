package com.restaurant.app.dto.response;

import com.restaurant.app.entity.enums.PointTransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PointTransactionResponse {
    private Long id;
    private Long orderId;
    private Integer pointsChange;
    private PointTransactionType type;
    private String description;
    private OffsetDateTime createdAt;
}
