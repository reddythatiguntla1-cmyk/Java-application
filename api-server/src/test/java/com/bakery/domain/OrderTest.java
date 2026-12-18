package com.bakery.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class OrderTest {

    @Test
    void totalIsSumOfLineTotals() {
        Order order = new Order("Asha", "9876543210", "12 MG Road, Bengaluru");

        order.addItem(new OrderItem(1L, "Butter Croissant", new BigDecimal("120"), 2));
        order.addItem(new OrderItem(2L, "Blueberry Muffin", new BigDecimal("80.50"), 1));

        assertEquals(new BigDecimal("320.50"), order.getTotal());
    }
}
