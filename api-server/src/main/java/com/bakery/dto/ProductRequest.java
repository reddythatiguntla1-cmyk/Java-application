package com.bakery.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Body for creating or updating a product from the admin page. */
public record ProductRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 500) String description,
        @NotBlank @Size(max = 50) String category,
        @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal price,
        @Size(max = 10) String emoji,
        @Size(max = 500) @Pattern(regexp = "^(https?://|/).*", message = "must be an http(s) URL or a site-relative path")
        String imageUrl,
        Boolean available) {

    /** Products are available unless the admin explicitly turns them off. */
    public boolean isAvailable() {
        return available == null || available;
    }
}
