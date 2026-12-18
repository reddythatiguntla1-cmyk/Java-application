package com.bakery.dto;

import com.bakery.domain.Order;
import com.bakery.domain.OrderItem;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String customerName,
        String customerPhone,
        String deliveryAddress,
        String paymentMethod,
        String status,
        BigDecimal total,
        Instant createdAt,
        List<Item> items) {

    public record Item(Long productId, String productName, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
    }

    public static OrderResponse from(Order order) {
        List<Item> items = order.getItems().stream()
                .map(OrderResponse::toItem)
                .toList();
        return new OrderResponse(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getDeliveryAddress(),
                order.getPaymentMethod(),
                order.getStatus(),
                order.getTotal(),
                order.getCreatedAt(),
                items);
    }

    private static Item toItem(OrderItem item) {
        return new Item(
                item.getProductId(),
                item.getProductName(),
                item.getUnitPrice(),
                item.getQuantity(),
                item.getLineTotal());
    }
}
