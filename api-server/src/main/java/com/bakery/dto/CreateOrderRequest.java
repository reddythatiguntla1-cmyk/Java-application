package com.bakery.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(
        @NotBlank @Size(max = 100) String customerName,
        @NotBlank @Size(max = 20) String customerPhone,
        @NotBlank @Size(max = 300) String deliveryAddress,
        @NotEmpty List<@Valid OrderLine> items) {

    public record OrderLine(
            @NotNull Long productId,
            @Min(1) @Max(99) int quantity) {
    }
}
